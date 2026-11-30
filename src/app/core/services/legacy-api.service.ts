import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal, WritableSignal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import {
  Client, ListingMode, Office, Owner, Property, PropertyStatus, PropertyType,
  Visit, VisitStatus,
} from '../models/domain.models';
import { API_URL } from './auth.service';

interface ApiPropertyRecord {
  id: string;
  reference: string;
  type: PropertyType;
  area: number | string;
  address: string;
  city: string;
  canton: string;
  zone: string;
  description: string;
  status: PropertyStatus;
  mode: ListingMode;
  salePrice: number | string | null;
  rentPrice: number | string | null;
  mainImage: string;
  gallery?: string[];
  features?: Record<string, unknown> | null;
  owner?: Owner;
  office?: Office;
  keyOffice?: Office | null;
}

interface ApiVisitRecord extends Omit<Visit, 'status' | 'propertyId' | 'clientId'> {
  status: string;
  property: { id: string };
  client: { id: string };
}

type PropertyInput = Omit<Property, 'id'> & { id?: string };

function numberValue(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function statusFromApi(status: string): VisitStatus {
  return status === 'realizada' ? 'completada' : status as VisitStatus;
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    const detail = (error as { error?: { message?: unknown } }).error?.message;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.join(' ');
  }
  return error instanceof Error ? error.message : fallback;
}

@Injectable({ providedIn: 'root' })
export class LegacyApiService {
  private readonly http = inject(HttpClient);
  private readonly loadingState = signal(false);
  private readonly errorState = signal('');

  readonly properties = signal<Property[]>([]);
  readonly owners = signal<Owner[]>([]);
  readonly offices = signal<Office[]>([]);
  readonly clients = signal<Client[]>([]);
  readonly visits = signal<Visit[]>([]);
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  async loadCatalog(): Promise<void> {
    this.loadingState.set(true);
    this.errorState.set('');
    try {
      const records = await firstValueFrom(
        this.http.get<ApiPropertyRecord[]>(`${API_URL}/catalog/properties`),
      );
      this.properties.set(records.map((record) => this.fromApiProperty(record)));
    } catch (error) {
      this.errorState.set(apiErrorMessage(error, 'No se pudo cargar el catálogo.'));
      throw error;
    } finally {
      this.loadingState.set(false);
    }
  }

  async loadAuthenticatedData(): Promise<void> {
    this.loadingState.set(true);
    this.errorState.set('');
    try {
      const [propertyResponse, owners, offices, clients, visits] = await firstValueFrom(forkJoin([
        this.http.get<{ items: ApiPropertyRecord[] }>(`${API_URL}/properties?page=1&limit=100`),
        this.http.get<Owner[]>(`${API_URL}/owners`),
        this.http.get<Office[]>(`${API_URL}/offices`),
        this.http.get<Client[]>(`${API_URL}/clients`),
        this.http.get<ApiVisitRecord[]>(`${API_URL}/visits`),
      ]));
      const properties = propertyResponse.items.map((record) => this.fromApiProperty(record));
      const mappedVisits = visits.map((visit) => ({
        id: visit.id,
        propertyId: visit.property.id,
        clientId: visit.client.id,
        date: visit.date,
        time: visit.time.slice(0, 5),
        status: statusFromApi(visit.status),
        comment: visit.comment,
      }));
      this.owners.set(owners);
      this.offices.set(offices);
      this.clients.set(clients);
      this.properties.set(properties);
      this.visits.set(mappedVisits);
    } catch (error) {
      this.errorState.set(apiErrorMessage(error, 'No se pudieron cargar los datos de la agencia.'));
      throw error;
    } finally {
      this.loadingState.set(false);
    }
  }

  async saveProperty(input: PropertyInput): Promise<void> {
    const body = this.toApiProperty(input);
    const saved = input.id
      ? await firstValueFrom(this.http.put<ApiPropertyRecord>(`${API_URL}/properties/${input.id}`, body))
      : await firstValueFrom(this.http.post<ApiPropertyRecord>(`${API_URL}/properties`, body));
    this.upsert(this.properties, this.fromApiProperty(saved));
  }

  async deleteProperty(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API_URL}/properties/${id}`));
    this.properties.update((items) => items.filter((item) => item.id !== id));
  }

  async saveOwner(input: Omit<Owner, 'id'> & { id?: string }): Promise<void> {
    const { id, ...body } = input;
    const saved = id
      ? await firstValueFrom(this.http.put<Owner>(`${API_URL}/owners/${id}`, body))
      : await firstValueFrom(this.http.post<Owner>(`${API_URL}/owners`, body));
    this.upsert(this.owners, saved);
  }

  async deleteOwner(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API_URL}/owners/${id}`));
    this.owners.update((items) => items.filter((item) => item.id !== id));
  }

  async saveOffice(input: Omit<Office, 'id'> & { id?: string }): Promise<void> {
    const { id, ...body } = input;
    const office = { ...body, city: body.canton };
    const saved = id
      ? await firstValueFrom(this.http.put<Office>(`${API_URL}/offices/${id}`, office))
      : await firstValueFrom(this.http.post<Office>(`${API_URL}/offices`, office));
    this.upsert(this.offices, saved);
  }

  async deleteOffice(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API_URL}/offices/${id}`));
    this.offices.update((items) => items.filter((item) => item.id !== id));
  }

  async saveClient(input: Omit<Client, 'id'>): Promise<Client> {
    const saved = await firstValueFrom(this.http.post<Client>(`${API_URL}/clients`, input));
    this.upsert(this.clients, saved);
    return saved;
  }

  async saveVisit(input: Omit<Visit, 'id'> & { id?: string }): Promise<void> {
    const { id, ...visit } = input;
    await firstValueFrom(this.http.post(`${API_URL}/visits`, {
      ...visit,
      ...(id ? { id } : {}),
      status: visit.status === 'completada' ? 'realizada' : visit.status,
    }));
    await this.loadAuthenticatedData();
  }

  private toApiProperty(property: PropertyInput): Record<string, unknown> {
    const features = property.type === 'villa' ? property.villaFeatures
      : property.type === 'local-comercial' ? property.commercialFeatures
        : { bedrooms: property.bedrooms, bathrooms: property.bathrooms };
    return {
      reference: property.reference,
      type: property.type,
      area: property.area,
      address: property.address,
      city: property.city,
      canton: property.canton,
      zone: property.zone,
      description: property.description,
      status: property.status,
      mode: property.mode,
      salePrice: property.salePrice ?? null,
      rentPrice: property.rentPrice ?? null,
      ownerId: property.ownerId,
      officeId: property.responsibleOfficeId,
      keyOfficeId: property.keyOfficeId ?? null,
      mainImage: property.mainImage,
      gallery: property.gallery,
      features: features ?? null,
    };
  }

  private fromApiProperty(record: ApiPropertyRecord): Property {
    const features = record.features ?? {};
    const bedrooms = numberValue(features['bedrooms']);
    const bathrooms = numberValue(features['bathrooms']);
    const lotArea = numberValue(features['lotArea']);
    const kitchens = numberValue(features['kitchens']);
    const accessCount = numberValue(features['accessCount']);
    const villaFeatures = record.type === 'villa' &&
      typeof features['development'] === 'string' &&
      bedrooms !== undefined && bathrooms !== undefined && lotArea !== undefined && kitchens !== undefined
      ? {
          development: features['development'],
          bedrooms,
          bathrooms,
          lotArea,
          kitchens,
          equipment: Array.isArray(features['equipment'])
            ? features['equipment'].filter((item): item is string => typeof item === 'string')
            : [],
        }
      : undefined;
    const commercialFeatures = record.type === 'local-comercial' && accessCount !== undefined
      ? { accessCount, conditioned: features['conditioned'] === true }
      : undefined;
    return {
      id: record.id,
      reference: record.reference,
      type: record.type,
      area: numberValue(record.area) ?? 0,
      address: record.address,
      city: record.city,
      canton: record.canton,
      zone: record.zone,
      description: record.description,
      status: record.status,
      mode: record.mode,
      salePrice: numberValue(record.salePrice),
      rentPrice: numberValue(record.rentPrice),
      ownerId: record.owner?.id ?? '',
      responsibleOfficeId: record.office?.id ?? '',
      keyOfficeId: record.keyOffice?.id,
      mainImage: record.mainImage,
      gallery: record.gallery ?? [record.mainImage],
      bedrooms: villaFeatures ? undefined : bedrooms,
      bathrooms: villaFeatures ? undefined : bathrooms,
      villaFeatures,
      commercialFeatures,
    };
  }

  private upsert<T extends { id: string }>(collection: WritableSignal<T[]>, item: T): void {
    collection.update((items) => items.some((current) => current.id === item.id)
      ? items.map((current) => current.id === item.id ? item : current)
      : [...items, item]);
  }
}
