import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { INITIAL_DATA } from '../data/initial-data';
import { RealEstateService } from './real-estate.service';

describe('RealEstateService', () => {
  let service: RealEstateService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
    service = TestBed.inject(RealEstateService);
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('loads the required demonstration records with valid relationships', () => {
    expect(service.properties()).toHaveLength(15);
    expect(service.owners()).toHaveLength(5);
    expect(service.offices()).toHaveLength(3);
    expect(service.visits()).toHaveLength(12);
    expect(new Set(service.properties().map((item) => item.type)).size).toBe(5);
    expect(new Set(service.properties().map((item) => item.city)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(service.properties().map((item) => item.mode)).size).toBe(3);
    expect(new Set(service.properties().map((item) => item.status)).size).toBeGreaterThanOrEqual(3);
    expect(
      new Set(service.properties().flatMap((item) => [item.salePrice, item.rentPrice]).filter((price) => price !== undefined)).size,
    ).toBeGreaterThan(5);
    expect(service.properties().every((item) => item.mainImage && item.gallery.length > 0)).toBe(true);
    expect(service.visits().every((visit) => service.properties().some((item) => item.id === visit.propertyId))).toBe(true);
    expect(service.visits().every((visit) => service.clients().some((item) => item.id === visit.clientId))).toBe(true);
  });

  it('rejects duplicate property references and prices incompatible with the mode', () => {
    const property = service.properties()[0];

    expect(() => service.saveProperty({ ...property, id: 'other-property' })).toThrowError(
      'La referencia del inmueble ya está registrada.',
    );
    expect(() =>
      service.saveProperty({
        ...property,
        id: 'invalid-mode',
        reference: 'INM-INVALID',
        mode: 'venta',
        salePrice: undefined,
        rentPrice: undefined,
      }),
    ).toThrowError('Los precios deben corresponder con la modalidad seleccionada.');
  });

  it('rejects negative area and prices but accepts separate prices for both modes', () => {
    const { id: _id, ...property } = service.properties()[0];
    expect(_id).toBeTruthy();

    expect(() =>
      service.saveProperty({ ...property, reference: 'INM-NEG-AREA', area: -1 }),
    ).toThrowError('La superficie debe ser un número mayor que cero.');
    expect(() =>
      service.saveProperty({ ...property, reference: 'INM-NEG-PRICE', salePrice: -1 }),
    ).toThrowError('Los precios deben ser números mayores que cero.');

    const both = service.saveProperty({
      ...property,
      reference: 'INM-BOTH-TEST',
      mode: 'ambas',
      salePrice: 180000,
      rentPrice: 775,
    });
    expect(both.salePrice).toBe(180000);
    expect(both.rentPrice).toBe(775);
  });

  it('blocks deletion of related owners and offices', () => {
    const owner = service.owners()[0];
    const office = service.offices()[0];

    const visit = INITIAL_DATA.visits[0];

    expect(() => service.deleteOwner(owner.id)).toThrowError(
      'No se puede eliminar un propietario con inmuebles asociados.',
    );
    expect(() => service.deleteOffice(office.id)).toThrowError(
      'No se puede eliminar una oficina asignada a inmuebles.',
    );
  });

  it('rejects missing visit relations and invalid calendar dates or times', () => {
    const visit = INITIAL_DATA.visits[0];

    expect(() =>
      service.saveVisit({ ...visit, id: 'visit-missing-property', propertyId: 'missing-property' }),
    ).toThrowError('Selecciona un inmueble existente.');
    expect(() =>
      service.saveVisit({ ...visit, id: 'visit-missing-client', clientId: 'missing-client' }),
    ).toThrowError('Selecciona un cliente existente.');
    expect(() =>
      service.saveVisit({ ...visit, id: 'visit-invalid-date', date: '2026-02-31' }),
    ).toThrowError('La fecha y la hora de la visita no son válidas.');
    expect(() =>
      service.saveVisit({ ...visit, id: 'visit-invalid-time', time: '25:00' }),
    ).toThrowError('La fecha y la hora de la visita no son válidas.');
  });

  it('rejects a conflicting visit time for the same property', () => {
    const visit = INITIAL_DATA.visits[0];

    expect(() =>
      service.saveVisit({ ...visit, id: 'visit-conflict', clientId: 'client-2' }),
    ).toThrowError('Ya existe una visita para ese inmueble en la misma fecha y hora.');
  });

  it('persists new records in local storage', () => {
    service.saveClient({
      identification: '0799999999',
      name: 'Cliente de prueba',
      phone: '0999999999',
      email: 'prueba@example.com',
    });

    const saved = JSON.parse(localStorage.getItem('inmo-gestion-360-data') ?? '{}');
    expect(saved.clients.some((client: { identification: string }) => client.identification === '0799999999')).toBe(true);
  });
});
