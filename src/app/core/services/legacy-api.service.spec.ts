import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { INITIAL_DATA } from '../data/initial-data';
import { API_URL } from './auth.service';
import { LegacyApiService } from './legacy-api.service';

describe('LegacyApiService', () => {
  let service: LegacyApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LegacyApiService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LegacyApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('maps legacy villa features to the API schema and maps the saved response back', async () => {
    const { id: _id, ...property } = INITIAL_DATA.properties.find((item) => item.type === 'villa')!;
    const saved = service.saveProperty(property);
    const request = http.expectOne(`${API_URL}/properties`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body.officeId).toBe(property.responsibleOfficeId);
    expect(request.request.body.ownerId).toBe(property.ownerId);
    expect(request.request.body.features).toEqual(property.villaFeatures);

    request.flush({
      ...request.request.body,
      id: 'api-villa-id',
      owner: { id: property.ownerId },
      office: { id: property.responsibleOfficeId },
      keyOffice: property.keyOfficeId ? { id: property.keyOfficeId } : null,
    });
    await saved;

    expect(service.properties()[0].id).toBe('api-villa-id');
    expect(service.properties()[0].villaFeatures).toEqual(property.villaFeatures);
  });

  it('supplies the API-required office city from the legacy canton field', async () => {
    const saved = service.saveOffice({
      name: 'Oficina de prueba',
      canton: 'Machala',
      address: 'Centro',
      phone: '072900000',
    });
    const request = http.expectOne(`${API_URL}/offices`);
    expect(request.request.body.city).toBe('Machala');
    request.flush({ ...request.request.body, id: 'api-office-id' });
    await saved;
    expect(service.offices()[0].id).toBe('api-office-id');
  });
});
