import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ListingMode, Property, PropertyType } from '../../core/models/domain.models';
import { API_URL } from '../../core/services/auth.service';
import { LegacyApiService } from '../../core/services/legacy-api.service';

@Component({
  standalone: true,
  imports: [CommonModule, DecimalPipe, FormsModule],
  selector: 'app-catalog',
  templateUrl: './catalog.component.html',
  styleUrl: './catalog.component.scss',
})
export class CatalogComponent implements OnInit {
  readonly service = inject(LegacyApiService);
  readonly properties = this.service.properties;
  readonly cities = computed(() => [...new Set(this.properties().map((item) => item.city))].sort());
  readonly cantons = computed(() => [...new Set(this.properties().map((item) => item.canton))].sort());
  readonly zones = computed(() => [...new Set(this.properties().map((item) => item.zone))].sort());
  readonly types: PropertyType[] = ['casa', 'departamento', 'villa', 'local-comercial', 'oficina'];

  query = '';
  city = '';
  canton = '';
  zone = '';
  type = '';
  mode = '';
  status = '';
  minPrice: number | null = null;
  maxPrice: number | null = null;
  minArea: number | null = null;
  minBedrooms: number | null = null;
  feature = '';
  sortBy = 'reference';
  page = 1;
  readonly pageSize = 6;
  viewMode: 'cards' | 'table' = 'cards';
  selectedProperty: Property | null = null;

  ngOnInit(): void {
    this.service.loadCatalog().catch(() => undefined);
  }

  get filteredProperties(): Property[] {
    const search = this.query.trim().toLocaleLowerCase();
    return this.properties()
      .filter((property) => {
        const searchable = [
          property.reference,
          property.type,
          property.address,
          property.city,
          property.canton,
          property.zone,
          property.description,
        ].join(' ').toLocaleLowerCase();
        const bedrooms = property.villaFeatures?.bedrooms ?? property.bedrooms ?? 0;
        const villaEquipment = property.villaFeatures?.equipment.join(' ').toLocaleLowerCase() ?? '';
        return (
          (!search || searchable.includes(search)) &&
          (!this.city || property.city === this.city) &&
          (!this.canton || property.canton === this.canton) &&
          (!this.zone || property.zone === this.zone) &&
          (!this.type || property.type === this.type) &&
          (!this.mode || property.mode === this.mode || property.mode === 'ambas') &&
          (!this.status || property.status === this.status) &&
          this.matchesPriceRange(property) &&
          (this.minArea === null || property.area >= this.minArea) &&
          (this.minBedrooms === null || bedrooms >= this.minBedrooms) &&
          (!this.feature.trim() || villaEquipment.includes(this.feature.trim().toLocaleLowerCase()))
        );
      })
      .sort((a, b) => {
        if (this.sortBy === 'area') return b.area - a.area;
        if (this.sortBy === 'price-asc') return (this.getPrice(a) ?? Infinity) - (this.getPrice(b) ?? Infinity);
        if (this.sortBy === 'price-desc') return (this.getPrice(b) ?? -Infinity) - (this.getPrice(a) ?? -Infinity);
        return a.reference.localeCompare(b.reference);
      });
  }

  get pageProperties(): Property[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredProperties.slice(start, start + this.pageSize);
  }

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.filteredProperties.length / this.pageSize));
  }

  get pages(): number[] {
    return Array.from({ length: this.pageCount }, (_, index) => index + 1);
  }

  getPrice(property: Property): number | null {
    if (this.mode === 'alquiler') return property.rentPrice ?? null;
    if (this.mode === 'venta') return property.salePrice ?? null;
    return property.salePrice ?? property.rentPrice ?? null;
  }

  private matchesPriceRange(property: Property): boolean {
    if (this.minPrice === null && this.maxPrice === null) return true;
    const prices =
      this.mode === 'alquiler'
        ? [property.rentPrice]
        : this.mode === 'venta'
          ? [property.salePrice]
          : [property.salePrice, property.rentPrice];
    return prices.some(
      (price) =>
        price !== undefined &&
        (this.minPrice === null || price >= this.minPrice) &&
        (this.maxPrice === null || price <= this.maxPrice),
    );
  }

  formatPrice(property: Property): string {
    if (property.mode === 'ambas') {
      return `$${property.salePrice?.toLocaleString('en-US')} venta · $${property.rentPrice?.toLocaleString('en-US')}/mes`;
    }
    const amount = property.salePrice ?? property.rentPrice ?? 0;
    return `$${amount.toLocaleString('en-US')}${property.mode === 'alquiler' ? '/mes' : ''}`;
  }

  imageUrl(url: string): string {
    return url.startsWith('/uploads/')
      ? `${API_URL.replace(/\/api\/?$/, '')}${url}`
      : url;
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

  modeLabel(mode: ListingMode): string {
    return { venta: 'En venta', alquiler: 'En alquiler', ambas: 'Venta y alquiler' }[mode];
  }

  clearFilters(): void {
    this.query = '';
    this.city = '';
    this.canton = '';
    this.zone = '';
    this.type = '';
    this.mode = '';
    this.status = '';
    this.minPrice = null;
    this.maxPrice = null;
    this.minArea = null;
    this.minBedrooms = null;
    this.feature = '';
    this.sortBy = 'reference';
    this.page = 1;
  }

  goToPage(page: number): void {
    this.page = Math.min(this.pageCount, Math.max(1, page));
  }

  onImageError(event: Event): void {
    const image = event.target;
    if (image instanceof HTMLImageElement && !image.src.endsWith('/property-placeholder.svg')) {
      image.src = '/property-placeholder.svg';
    }
  }
}
