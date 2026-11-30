import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { INITIAL_DATA } from '../../core/data/initial-data';
import { API_URL } from '../../core/services/auth.service';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('builds property indicators and visit charts from API data', async () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    http.expectOne(`${API_URL}/properties?page=1&limit=100`).flush({
      items: INITIAL_DATA.properties.map((property) => ({
        ...property,
        salePrice: property.salePrice ?? null,
        rentPrice: property.rentPrice ?? null,
        owner: { id: property.ownerId },
        office: { id: property.responsibleOfficeId },
        features: property.villaFeatures ?? property.commercialFeatures ?? {},
      })),
      total: INITIAL_DATA.properties.length,
    });
    http.expectOne(`${API_URL}/owners`).flush(INITIAL_DATA.owners);
    http.expectOne(`${API_URL}/offices`).flush(INITIAL_DATA.offices);
    http.expectOne(`${API_URL}/clients`).flush(INITIAL_DATA.clients);
    http.expectOne(`${API_URL}/visits`).flush(INITIAL_DATA.visits.map((visit) => ({
      ...visit,
      status: visit.status === 'completada' ? 'realizada' : visit.status,
      property: { id: visit.propertyId },
      client: { id: visit.clientId },
    })));
    await fixture.whenStable();

    const dashboard = fixture.componentInstance;
    expect(dashboard.properties().length).toBe(INITIAL_DATA.properties.length);
    expect(dashboard.availableCount()).toBe(INITIAL_DATA.properties.filter((item) => item.status === 'disponible').length);
    expect(dashboard.cityStats().length).toBeGreaterThan(0);
    expect(dashboard.visits().length).toBe(INITIAL_DATA.visits.length);
  });
});
