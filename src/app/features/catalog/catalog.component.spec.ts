import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { INITIAL_DATA } from '../../core/data/initial-data';
import { API_URL } from '../../core/services/auth.service';
import { CatalogComponent } from './catalog.component';

describe('CatalogComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CatalogComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  function loadCatalog(fixture: ReturnType<typeof TestBed.createComponent<CatalogComponent>>) {
    fixture.detectChanges();
    http.expectOne(`${API_URL}/catalog/properties`).flush(INITIAL_DATA.properties.map((property) => {
      const { ownerId: _ownerId, responsibleOfficeId: _officeId, keyOfficeId: _keyOfficeId,
        villaFeatures, commercialFeatures, ...record } = property;
      return {
        ...record,
        salePrice: property.salePrice ?? null,
        rentPrice: property.rentPrice ?? null,
        features: villaFeatures ?? commercialFeatures ?? {
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
        },
      };
    }));
    return fixture.whenStable();
  }

  it('matches either sale or rent price for properties listed in both modes', async () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    await loadCatalog(fixture);
    const catalog = fixture.componentInstance;
    catalog.minPrice = 900;
    catalog.maxPrice = 1000;

    expect(catalog.filteredProperties.some((property) => property.reference === 'INM-003')).toBe(true);
  });

  it('sorts a filtered copy without changing the source property list', async () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    await loadCatalog(fixture);
    const catalog = fixture.componentInstance;
    const source = catalog.properties();
    const originalIds = source.map((property) => property.id);
    catalog.mode = 'alquiler';
    catalog.status = 'disponible';
    catalog.sortBy = 'price-asc';

    const result = catalog.filteredProperties;

    expect(result[0].rentPrice).toBe(350);
    expect(catalog.properties()).toBe(source);
    expect(source.map((property) => property.id)).toEqual(originalIds);
  });

  it('presents the same paginated results as a table when selected', async () => {
    const fixture = TestBed.createComponent(CatalogComponent);
    fixture.componentInstance.viewMode = 'table';
    await loadCatalog(fixture);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.catalog-table')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.catalog-table tbody tr')).toHaveLength(6);
  });

  it('resolves uploaded photos from the API host and preserves local asset paths', () => {
    const catalog = TestBed.createComponent(CatalogComponent).componentInstance;

    expect(catalog.imageUrl('/uploads/property-1.webp')).toBe(`${API_URL.replace(/\/api\/?$/, '')}/uploads/property-1.webp`);
    expect(catalog.imageUrl('/property-placeholder.svg')).toBe('/property-placeholder.svg');
  });
});
