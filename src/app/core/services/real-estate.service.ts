import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { INITIAL_DATA } from '../data/initial-data';
import {
  Client,
  Office,
  Owner,
  Property,
  RealEstateData,
  Visit,
} from '../models/domain.models';

const STORAGE_KEY = 'inmo-gestion-360-data';
type StoredRecord = Record<string, unknown> & { id: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRealEstateData(value: unknown): value is RealEstateData {
  if (!isRecord(value)) return false;
  const collections = ['properties', 'owners', 'offices', 'clients', 'visits'] as const;
  const hasIds = (items: unknown[]): items is StoredRecord[] =>
    items.every((item) => isRecord(item) && typeof item['id'] === 'string' && item['id'].length > 0);
  const properties = value['properties'];
  const owners = value['owners'];
  const offices = value['offices'];
  const clients = value['clients'];
  const visits = value['visits'];
  if (
    !Array.isArray(properties) || !Array.isArray(owners) || !Array.isArray(offices) ||
    !Array.isArray(clients) || !Array.isArray(visits) ||
    ![properties, owners, offices, clients, visits].every(hasIds)
  ) return false;

  const ownerIds = new Set(owners.map((item) => item.id));
  const officeIds = new Set(offices.map((item) => item.id));
  const propertyIds = new Set(properties.map((item) => item.id));
  const clientIds = new Set(clients.map((item) => item.id));
  const uniqueIds = [properties, owners, offices, clients, visits].every(
    (items) => new Set(items.map((item) => item.id)).size === items.length,
  );
  const propertiesValid = properties.every(
    (item) =>
      typeof item.ownerId === 'string' &&
      ownerIds.has(item.ownerId) &&
      typeof item.responsibleOfficeId === 'string' &&
      officeIds.has(item.responsibleOfficeId) &&
      (item.keyOfficeId === undefined || (typeof item.keyOfficeId === 'string' && officeIds.has(item.keyOfficeId))),
  );
  const visitsValid = visits.every(
    (item) =>
      typeof item.propertyId === 'string' &&
      propertyIds.has(item.propertyId) &&
      typeof item.clientId === 'string' &&
      clientIds.has(item.clientId),
  );

  return uniqueIds && propertiesValid && visitsValid;
}

@Injectable({ providedIn: 'root' })
export class RealEstateService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly browser = isPlatformBrowser(this.platformId);
  private readonly storageMessage = signal<string | null>(null);
  private readonly state = signal<RealEstateData>(this.loadData());

  readonly data = this.state.asReadonly();
  readonly properties = computed(() => this.state().properties);
  readonly owners = computed(() => this.state().owners);
  readonly offices = computed(() => this.state().offices);
  readonly clients = computed(() => this.state().clients);
  readonly visits = computed(() => this.state().visits);
  readonly error = this.storageMessage.asReadonly();

  private loadData(): RealEstateData {
    if (!this.browser) return structuredClone(INITIAL_DATA);

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return structuredClone(INITIAL_DATA);
      const parsed: unknown = JSON.parse(saved);
      if (!isRealEstateData(parsed)) {
        this.storageMessage.set('Los datos guardados no tienen una estructura válida; se cargaron los datos de demostración.');
        return structuredClone(INITIAL_DATA);
      }
      return parsed;
    } catch (error) {
      this.storageMessage.set(
        error instanceof Error
          ? `No se pudieron leer los datos guardados: ${error.message}`
          : 'No se pudieron leer los datos guardados.',
      );
      return structuredClone(INITIAL_DATA);
    }
  }

  saveProperty(input: Omit<Property, 'id'> & { id?: string }): Property {
    this.validateProperty(input);
    const id = input.id || crypto.randomUUID();
    const duplicate = this.properties().find(
      (item) => item.reference.trim().toLowerCase() === input.reference.trim().toLowerCase() && item.id !== id,
    );
    if (duplicate) throw new Error('La referencia del inmueble ya está registrada.');
    if (input.id && !this.properties().some((item) => item.id === input.id)) {
      throw new Error('No se encontró el inmueble que se desea modificar.');
    }

    const property: Property = { ...input, id };
    this.commit({
      ...this.state(),
      properties: input.id
        ? this.properties().map((item) => (item.id === id ? property : item))
        : [...this.properties(), property],
    });
    return property;
  }

  deleteProperty(id: string): void {
    if (!this.properties().some((property) => property.id === id)) {
      throw new Error('No se encontró el inmueble que se desea eliminar.');
    }
    if (this.visits().some((visit) => visit.propertyId === id)) {
      throw new Error('No se puede eliminar un inmueble con visitas asociadas.');
    }
    this.commit({ ...this.state(), properties: this.properties().filter((item) => item.id !== id) });
  }

  saveOwner(input: Omit<Owner, 'id'> & { id?: string }): Owner {
    if (!input.name.trim() || !input.identification.trim() || !input.phone.trim() || !input.email.trim()) {
      throw new Error('Completa todos los datos del propietario.');
    }
    this.requireUnique(this.owners(), input.identification, input.id, 'La identificación del propietario ya existe.');
    if (input.id && !this.owners().some((item) => item.id === input.id)) {
      throw new Error('No se encontró el propietario que se desea modificar.');
    }
    const owner = { ...input, id: input.id || crypto.randomUUID() };
    this.commit({
      ...this.state(),
      owners: input.id
        ? this.owners().map((item) => (item.id === owner.id ? owner : item))
        : [...this.owners(), owner],
    });
    return owner;
  }

  deleteOwner(id: string): void {
    if (!this.owners().some((owner) => owner.id === id)) {
      throw new Error('No se encontró el propietario que se desea eliminar.');
    }
    if (this.properties().some((property) => property.ownerId === id)) {
      throw new Error('No se puede eliminar un propietario con inmuebles asociados.');
    }
    this.commit({ ...this.state(), owners: this.owners().filter((item) => item.id !== id) });
  }

  saveOffice(input: Omit<Office, 'id'> & { id?: string }): Office {
    if (!input.name.trim() || !input.canton.trim() || !input.address.trim() || !input.phone.trim()) {
      throw new Error('Completa todos los datos de la oficina.');
    }
    if (input.id && !this.offices().some((item) => item.id === input.id)) {
      throw new Error('No se encontró la oficina que se desea modificar.');
    }
    const office = { ...input, id: input.id || crypto.randomUUID() };
    this.commit({
      ...this.state(),
      offices: input.id
        ? this.offices().map((item) => (item.id === office.id ? office : item))
        : [...this.offices(), office],
    });
    return office;
  }

  deleteOffice(id: string): void {
    if (!this.offices().some((office) => office.id === id)) {
      throw new Error('No se encontró la oficina que se desea eliminar.');
    }
    if (
      this.properties().some(
        (property) => property.responsibleOfficeId === id || property.keyOfficeId === id,
      )
    ) {
      throw new Error('No se puede eliminar una oficina asignada a inmuebles.');
    }
    this.commit({ ...this.state(), offices: this.offices().filter((item) => item.id !== id) });
  }

  saveClient(input: Omit<Client, 'id'> & { id?: string }): Client {
    if (!input.name.trim() || !input.identification.trim() || !input.phone.trim() || !input.email.trim()) {
      throw new Error('Completa todos los datos del cliente.');
    }
    this.requireUnique(this.clients(), input.identification, input.id, 'La identificación del cliente ya existe.');
    if (input.id && !this.clients().some((item) => item.id === input.id)) {
      throw new Error('No se encontró el cliente que se desea modificar.');
    }
    const client = { ...input, id: input.id || crypto.randomUUID() };
    this.commit({
      ...this.state(),
      clients: input.id
        ? this.clients().map((item) => (item.id === client.id ? client : item))
        : [...this.clients(), client],
    });
    return client;
  }

  saveVisit(input: Omit<Visit, 'id'> & { id?: string }): Visit {
    if (!this.properties().some((item) => item.id === input.propertyId)) {
      throw new Error('Selecciona un inmueble existente.');
    }
    if (!this.clients().some((item) => item.id === input.clientId)) {
      throw new Error('Selecciona un cliente existente.');
    }
    if (!this.isValidDateTime(input.date, input.time)) {
      throw new Error('La fecha y la hora de la visita no son válidas.');
    }
    if (input.status === 'programada' && new Date(`${input.date}T${input.time}:00`).getTime() <= Date.now()) {
      throw new Error('Una visita programada debe tener una fecha y hora futuras.');
    }
    const id = input.id || crypto.randomUUID();
    if (
      input.status !== 'cancelada' &&
      this.visits().some(
        (visit) =>
          visit.id !== id &&
          visit.status !== 'cancelada' &&
          visit.propertyId === input.propertyId &&
          visit.date === input.date &&
          visit.time === input.time,
      )
    ) {
      throw new Error('Ya existe una visita para ese inmueble en la misma fecha y hora.');
    }
    if (input.id && !this.visits().some((item) => item.id === input.id)) {
      throw new Error('No se encontró la visita que se desea modificar.');
    }

    const visit = { ...input, id };
    this.commit({
      ...this.state(),
      visits: input.id
        ? this.visits().map((item) => (item.id === id ? visit : item))
        : [...this.visits(), visit],
    });
    return visit;
  }

  private validateProperty(property: Omit<Property, 'id'> & { id?: string }): void {
    if (!property.reference.trim()) throw new Error('La referencia es obligatoria.');
    if (![property.address, property.city, property.canton, property.zone, property.description].every((value) => value.trim())) {
      throw new Error('Completa la dirección, ubicación y descripción del inmueble.');
    }
    if (!Number.isFinite(property.area) || property.area <= 0) {
      throw new Error('La superficie debe ser un número mayor que cero.');
    }
    if (!this.owners().some((item) => item.id === property.ownerId)) {
      throw new Error('Selecciona un propietario existente.');
    }
    if (!this.offices().some((item) => item.id === property.responsibleOfficeId)) {
      throw new Error('Selecciona una oficina responsable existente.');
    }
    if (property.keyOfficeId && !this.offices().some((item) => item.id === property.keyOfficeId)) {
      throw new Error('Selecciona una oficina de custodia existente.');
    }

    const saleRequired = property.mode === 'venta' || property.mode === 'ambas';
    const rentRequired = property.mode === 'alquiler' || property.mode === 'ambas';
    if (saleRequired !== (property.salePrice !== undefined) || rentRequired !== (property.rentPrice !== undefined)) {
      throw new Error('Los precios deben corresponder con la modalidad seleccionada.');
    }
    if (
      (property.salePrice !== undefined && (!Number.isFinite(property.salePrice) || property.salePrice <= 0)) ||
      (property.rentPrice !== undefined && (!Number.isFinite(property.rentPrice) || property.rentPrice <= 0))
    ) {
      throw new Error('Los precios deben ser números mayores que cero.');
    }
    if (property.type === 'villa') {
      const villa = property.villaFeatures;
      if (!villa || !villa.development.trim() || ![villa.lotArea, villa.bedrooms, villa.bathrooms, villa.kitchens].every(Number.isFinite) || villa.lotArea <= 0 || villa.bedrooms < 0 || villa.bathrooms < 0 || villa.kitchens < 0) {
        throw new Error('Completa las características numéricas y la urbanización de la villa.');
      }
    }
    if (property.type === 'local-comercial') {
      const commercial = property.commercialFeatures;
      if (!commercial || !Number.isInteger(commercial.accessCount) || commercial.accessCount < 1) {
        throw new Error('El local comercial debe tener al menos un acceso registrado.');
      }
    }
  }

  private isValidDateTime(date: string, time: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);
    const parsed = new Date(year, month - 1, day, hour, minute);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day &&
      parsed.getHours() === hour &&
      parsed.getMinutes() === minute
    );
  }

  private requireUnique(items: { id: string; identification: string }[], identification: string, id: string | undefined, message: string): void {
    if (
      items.some(
        (item) => item.identification === identification.trim() && item.id !== id,
      )
    ) {
      throw new Error(message);
    }
  }

  private commit(data: RealEstateData): void {
    if (this.browser) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (error) {
        const message = error instanceof Error ? error.message : 'error desconocido';
        this.storageMessage.set(`No se pudieron guardar los cambios: ${message}`);
        throw new Error(`No se pudieron guardar los cambios: ${message}`);
      }
    }
    this.state.set(data);
    this.storageMessage.set(null);
  }
}
