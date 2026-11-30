import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ListingMode,
  Office,
  Owner,
  Property,
  PropertyStatus,
  PropertyType,
} from '../../core/models/domain.models';
import { apiErrorMessage, LegacyApiService } from '../../core/services/legacy-api.service';

type AdminTab = 'inmuebles' | 'propietarios' | 'oficinas';

interface PropertyForm {
  reference: string;
  type: PropertyType;
  area: number | null;
  address: string;
  city: string;
  canton: string;
  zone: string;
  description: string;
  status: PropertyStatus;
  mode: ListingMode;
  salePrice: number | null;
  rentPrice: number | null;
  ownerId: string;
  responsibleOfficeId: string;
  keyOfficeId: string;
  mainImage: string;
  gallery: string;
  bedrooms: number | null;
  bathrooms: number | null;
  lotArea: number | null;
  development: string;
  kitchens: number | null;
  equipment: string;
  accessCount: number | null;
  conditioned: boolean;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-administration',
  templateUrl: './administration.component.html',
  styleUrl: './administration.component.scss',
})
export class AdministrationComponent implements OnInit {
  readonly service = inject(LegacyApiService);
  readonly propertyTypes: PropertyType[] = ['casa', 'departamento', 'villa', 'local-comercial', 'oficina'];
  readonly propertyStatuses: PropertyStatus[] = ['disponible', 'reservado', 'vendido', 'alquilado'];
  readonly listingModes: ListingMode[] = ['venta', 'alquiler', 'ambas'];
  tab: AdminTab = 'inmuebles';
  showForm = true;
  message = '';
  error = '';
  editingId = '';
  propertyForm = this.emptyPropertyForm();
  ownerForm = this.emptyOwnerForm();
  officeForm = this.emptyOfficeForm();

  ngOnInit(): void {
    this.service.loadAuthenticatedData().catch((error: unknown) => {
      this.error = apiErrorMessage(error, 'No se pudieron cargar los datos de administración.');
    });
  }

  typeLabel(type: PropertyType): string {
    return {
      casa: 'Casa',
      departamento: 'Departamento',
      villa: 'Villa',
      'local-comercial': 'Local comercial',
      oficina: 'Oficina',
    }[type];
  }

  selectTab(tab: AdminTab): void {
    this.tab = tab;
    this.resetForms();
    this.showForm = true;
  }

  async saveProperty(): Promise<void> {
    this.clearMessages();
    try {
      const form = this.propertyForm;
      const mainImage = form.mainImage.trim() || '/property-placeholder.svg';
      await this.service.saveProperty({
        ...(this.editingId ? { id: this.editingId } : {}),
        reference: form.reference.trim(),
        type: form.type,
        area: Number(form.area),
        address: form.address.trim(),
        city: form.city.trim(),
        canton: form.canton.trim(),
        zone: form.zone.trim(),
        description: form.description.trim(),
        status: form.status,
        mode: form.mode,
        salePrice: form.mode === 'alquiler' ? undefined : Number(form.salePrice),
        rentPrice: form.mode === 'venta' ? undefined : Number(form.rentPrice),
        ownerId: form.ownerId,
        responsibleOfficeId: form.responsibleOfficeId,
        keyOfficeId: form.keyOfficeId || undefined,
        mainImage,
        gallery: form.gallery.split(',').map((item) => item.trim()).filter(Boolean).length
          ? form.gallery.split(',').map((item) => item.trim()).filter(Boolean)
          : [mainImage],
        bedrooms: form.type === 'villa' ? undefined : Number(form.bedrooms) || undefined,
        bathrooms: form.type === 'villa' ? undefined : Number(form.bathrooms) || undefined,
        villaFeatures: form.type === 'villa'
          ? {
              lotArea: Number(form.lotArea),
              development: form.development.trim(),
              bedrooms: Number(form.bedrooms),
              bathrooms: Number(form.bathrooms),
              kitchens: Number(form.kitchens),
              equipment: form.equipment.split(',').map((item) => item.trim()).filter(Boolean),
            }
          : undefined,
        commercialFeatures: form.type === 'local-comercial'
          ? { accessCount: Number(form.accessCount), conditioned: form.conditioned }
          : undefined,
      });
      this.message = this.editingId ? 'Inmueble actualizado correctamente.' : 'Inmueble creado correctamente.';
      this.resetForms();
      this.showForm = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el inmueble.';
    }
  }

  editProperty(property: Property): void {
    this.clearMessages();
    this.editingId = property.id;
    this.showForm = true;
    this.propertyForm = {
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
      responsibleOfficeId: property.responsibleOfficeId,
      keyOfficeId: property.keyOfficeId ?? '',
      mainImage: property.mainImage,
      gallery: property.gallery.join(', '),
      bedrooms: property.villaFeatures?.bedrooms ?? property.bedrooms ?? null,
      bathrooms: property.villaFeatures?.bathrooms ?? property.bathrooms ?? null,
      lotArea: property.villaFeatures?.lotArea ?? null,
      development: property.villaFeatures?.development ?? '',
      kitchens: property.villaFeatures?.kitchens ?? null,
      equipment: property.villaFeatures?.equipment.join(', ') ?? '',
      accessCount: property.commercialFeatures?.accessCount ?? null,
      conditioned: property.commercialFeatures?.conditioned ?? false,
    };
  }

  async deleteProperty(property: Property): Promise<void> {
    if (!window.confirm(`¿Eliminar el inmueble ${property.reference}?`)) return;
    this.clearMessages();
    try {
      await this.service.deleteProperty(property.id);
      this.message = 'Inmueble eliminado correctamente.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo eliminar el inmueble.';
    }
  }

  async saveOwner(): Promise<void> {
    this.clearMessages();
    try {
      const editing = Boolean(this.editingId);
      await this.service.saveOwner({
        ...(this.editingId ? { id: this.editingId } : {}),
        identification: this.ownerForm.identification.trim(),
        name: this.ownerForm.name.trim(),
        phone: this.ownerForm.phone.trim(),
        email: this.ownerForm.email.trim(),
      });
      this.message = editing ? 'Propietario actualizado correctamente.' : 'Propietario creado correctamente.';
      this.resetForms();
      this.showForm = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el propietario.';
    }
  }

  editOwner(owner: Owner): void {
    this.clearMessages();
    this.editingId = owner.id;
    this.showForm = true;
    this.ownerForm = { ...owner };
  }

  async deleteOwner(owner: Owner): Promise<void> {
    if (!window.confirm(`¿Eliminar al propietario ${owner.name}?`)) return;
    this.clearMessages();
    try {
      await this.service.deleteOwner(owner.id);
      this.message = 'Propietario eliminado correctamente.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo eliminar el propietario.';
    }
  }

  async saveOffice(): Promise<void> {
    this.clearMessages();
    try {
      const editing = Boolean(this.editingId);
      await this.service.saveOffice({
        ...(this.editingId ? { id: this.editingId } : {}),
        name: this.officeForm.name.trim(),
        canton: this.officeForm.canton.trim(),
        address: this.officeForm.address.trim(),
        phone: this.officeForm.phone.trim(),
      });
      this.message = editing ? 'Oficina actualizada correctamente.' : 'Oficina creada correctamente.';
      this.resetForms();
      this.showForm = false;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar la oficina.';
    }
  }

  editOffice(office: Office): void {
    this.clearMessages();
    this.editingId = office.id;
    this.showForm = true;
    this.officeForm = { ...office };
  }

  async deleteOffice(office: Office): Promise<void> {
    if (!window.confirm(`¿Eliminar la oficina ${office.name}?`)) return;
    this.clearMessages();
    try {
      await this.service.deleteOffice(office.id);
      this.message = 'Oficina eliminada correctamente.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo eliminar la oficina.';
    }
  }

  private emptyPropertyForm(): PropertyForm {
    return {
      reference: '', type: 'casa', area: null, address: '', city: '', canton: '', zone: '',
      description: '', status: 'disponible', mode: 'venta', salePrice: null, rentPrice: null,
      ownerId: '', responsibleOfficeId: '', keyOfficeId: '', mainImage: '', gallery: '',
      bedrooms: null, bathrooms: null, lotArea: null, development: '', kitchens: null,
      equipment: '', accessCount: null, conditioned: false,
    };
  }

  private emptyOwnerForm(): Omit<Owner, 'id'> {
    return { identification: '', name: '', phone: '', email: '' };
  }

  private emptyOfficeForm(): Omit<Office, 'id'> {
    return { name: '', canton: '', address: '', phone: '' };
  }

  private resetForms(): void {
    this.editingId = '';
    this.propertyForm = this.emptyPropertyForm();
    this.ownerForm = this.emptyOwnerForm();
    this.officeForm = this.emptyOfficeForm();
  }

  private clearMessages(): void {
    this.message = '';
    this.error = '';
  }
}
