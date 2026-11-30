import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Property, PropertyType } from '../../core/models/domain.models';
import { apiErrorMessage, LegacyApiService } from '../../core/services/legacy-api.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class ReportsComponent implements OnInit {
  readonly service = inject(LegacyApiService);
  readonly properties = this.service.properties;
  readonly today = new Date();
  selectedId = '';
  cityFilter = '';
  typeFilter = '';
  statusFilter = '';
  error = '';

  ngOnInit(): void {
    this.service.loadAuthenticatedData().then(() => {
      this.selectedId = this.properties()[0]?.id ?? '';
    }).catch((error: unknown) => {
      this.error = apiErrorMessage(error, 'No se pudieron cargar los datos del reporte.');
    });
  }

  get property(): Property | undefined {
    return this.properties().find((item) => item.id === this.selectedId);
  }

  get owner() {
    return this.service.owners().find((item) => item.id === this.property?.ownerId);
  }

  get responsibleOffice() {
    return this.service.offices().find((item) => item.id === this.property?.responsibleOfficeId);
  }

  get keyOffice() {
    return this.service.offices().find((item) => item.id === this.property?.keyOfficeId);
  }

  get propertyVisits() {
    return this.service.visits()
      .filter((visit) => visit.propertyId === this.selectedId)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }

  get filteredProperties(): Property[] {
    return this.properties().filter(
      (item) =>
        (!this.cityFilter || item.city === this.cityFilter) &&
        (!this.typeFilter || item.type === this.typeFilter) &&
        (!this.statusFilter || item.status === this.statusFilter),
    );
  }

  onFilterChange(): void {
    if (!this.filteredProperties.some((item) => item.id === this.selectedId)) {
      this.selectedId = this.filteredProperties[0]?.id ?? '';
    }
  }

  get cities(): string[] {
    return [...new Set(this.properties().map((item) => item.city))].sort();
  }

  get typeOptions(): PropertyType[] {
    return ['casa', 'departamento', 'villa', 'local-comercial', 'oficina'];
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

  priceLabel(property: Property): string {
    if (property.mode === 'ambas') {
      return `$${property.salePrice?.toLocaleString('en-US')} venta · $${property.rentPrice?.toLocaleString('en-US')}/mes`;
    }
    return `$${(property.salePrice ?? property.rentPrice ?? 0).toLocaleString('en-US')}${property.mode === 'alquiler' ? '/mes' : ''}`;
  }

  clientName(clientId: string): string {
    return this.service.clients().find((client) => client.id === clientId)?.name ?? 'Cliente no disponible';
  }

  printSheet(): void {
    window.print();
  }

  onImageError(event: Event): void {
    const image = event.target;
    if (image instanceof HTMLImageElement && !image.src.endsWith('/property-placeholder.svg')) {
      image.src = '/property-placeholder.svg';
    }
  }
}
