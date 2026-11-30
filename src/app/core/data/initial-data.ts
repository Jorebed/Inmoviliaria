import { Property, RealEstateData } from '../models/domain.models';

const photos = [
  'photo-1600585154340-be6161a56a0c',
  'photo-1600607687939-ce8a6c25118c',
  'photo-1600566753086-00f18fb6b3ea',
  'photo-1600607687920-4e2a09cf159d',
  'photo-1600566753190-17f0baa2a6c3',
  'photo-1600607687644-c7171b42498f',
  'photo-1600566753190-6c8c0c01f9f5',
  'photo-1600607687939-ce8a6c25118c',
  'photo-1600585154526-990dced4db0d',
  'photo-1600566752355-35792bedcfea',
  'photo-1600607687920-4e2a09cf159d',
  'photo-1600566753086-00f18fb6b3ea',
  'photo-1600585154340-be6161a56a0c',
  'photo-1600607687644-c7171b42498f',
  'photo-1600566753190-17f0baa2a6c3',
];

type PropertySeed = Omit<Property, 'id' | 'mainImage' | 'gallery'> & {
  imageIndex: number;
};

function createProperty(seed: PropertySeed): Property {
  const { imageIndex, ...property } = seed;
  const image = `https://images.unsplash.com/${photos[imageIndex]}?auto=format&fit=crop&w=1200&q=85`;

  return {
    ...property,
    id: `property-${imageIndex + 1}`,
    mainImage: image,
    gallery: [image, `https://images.unsplash.com/${photos[(imageIndex + 1) % photos.length]}?auto=format&fit=crop&w=1200&q=85`],
  };
}

export const INITIAL_DATA: RealEstateData = {
  offices: [
    { id: 'office-machala', name: 'InmoGestión Machala', canton: 'Machala', address: 'Av. 25 de Junio y Rocafuerte', phone: '072930101' },
    { id: 'office-pasaje', name: 'InmoGestión Pasaje', canton: 'Pasaje', address: 'Calle Bolívar y Municipalidad', phone: '072910202' },
    { id: 'office-santa-rosa', name: 'InmoGestión Santa Rosa', canton: 'Santa Rosa', address: 'Av. Joffre Lima y Cuenca', phone: '072940303' },
  ],
  owners: [
    { id: 'owner-1', identification: '0701234567', name: 'María Fernanda Rojas', phone: '0991234567', email: 'maria.rojas@example.com' },
    { id: 'owner-2', identification: '0702345678', name: 'Carlos Alberto León', phone: '0982345678', email: 'carlos.leon@example.com' },
    { id: 'owner-3', identification: '0703456789', name: 'Daniela Pacheco Ruiz', phone: '0973456789', email: 'daniela.pacheco@example.com' },
    { id: 'owner-4', identification: '0704567890', name: 'Jorge Luis Córdova', phone: '0964567890', email: 'jorge.cordova@example.com' },
    { id: 'owner-5', identification: '0705678901', name: 'Patricia Sánchez Mora', phone: '0955678901', email: 'patricia.sanchez@example.com' },
  ],
  clients: [
    { id: 'client-1', identification: '0706789012', name: 'Andrés Velez', phone: '0996789012', email: 'andres.velez@example.com' },
    { id: 'client-2', identification: '0707890123', name: 'Sofía Cedeño', phone: '0987890123', email: 'sofia.cedeno@example.com' },
    { id: 'client-3', identification: '0708901234', name: 'Miguel Herrera', phone: '0978901234', email: 'miguel.herrera@example.com' },
    { id: 'client-4', identification: '0709012345', name: 'Valeria Torres', phone: '0969012345', email: 'valeria.torres@example.com' },
    { id: 'client-5', identification: '0710123456', name: 'Roberto Jaramillo', phone: '0950123456', email: 'roberto.jaramillo@example.com' },
  ],
  properties: [
    createProperty({ imageIndex: 0, reference: 'INM-001', type: 'casa', area: 180, address: 'Urb. Ciudad Verde, mz. 4', city: 'Machala', canton: 'Machala', zone: 'Norte', description: 'Casa familiar con patio y acabados modernos.', status: 'disponible', mode: 'venta', salePrice: 125000, ownerId: 'owner-1', responsibleOfficeId: 'office-machala', keyOfficeId: 'office-machala', bedrooms: 3, bathrooms: 2 }),
    createProperty({ imageIndex: 1, reference: 'INM-002', type: 'departamento', area: 95, address: 'Av. Arizaga y Guayas', city: 'Machala', canton: 'Machala', zone: 'Centro', description: 'Departamento iluminado cerca de servicios.', status: 'disponible', mode: 'alquiler', rentPrice: 520, ownerId: 'owner-2', responsibleOfficeId: 'office-machala', keyOfficeId: 'office-pasaje', bedrooms: 2, bathrooms: 2 }),
    createProperty({ imageIndex: 2, reference: 'INM-003', type: 'villa', area: 240, address: 'Urb. Las Brisas, villa 18', city: 'Machala', canton: 'Machala', zone: 'Sur', description: 'Villa amplia en urbanización privada.', status: 'disponible', mode: 'ambas', salePrice: 198000, rentPrice: 950, ownerId: 'owner-3', responsibleOfficeId: 'office-machala', keyOfficeId: 'office-machala', villaFeatures: { lotArea: 360, development: 'Las Brisas', bedrooms: 4, bathrooms: 3, kitchens: 1, equipment: ['Piscina', 'Garaje', 'Aire acondicionado'] } }),
    createProperty({ imageIndex: 3, reference: 'INM-004', type: 'local-comercial', area: 110, address: 'Junín y Sucre, local 2', city: 'Machala', canton: 'Machala', zone: 'Centro', description: 'Local en zona comercial de alto tránsito.', status: 'reservado', mode: 'alquiler', rentPrice: 780, ownerId: 'owner-4', responsibleOfficeId: 'office-machala', commercialFeatures: { accessCount: 2, conditioned: true } }),
    createProperty({ imageIndex: 4, reference: 'INM-005', type: 'oficina', area: 72, address: 'Edif. Plaza Central, piso 3', city: 'Machala', canton: 'Machala', zone: 'Centro', description: 'Oficina con recepción y sala de reuniones.', status: 'disponible', mode: 'alquiler', rentPrice: 460, ownerId: 'owner-5', responsibleOfficeId: 'office-machala', keyOfficeId: 'office-machala' }),
    createProperty({ imageIndex: 5, reference: 'INM-006', type: 'casa', area: 145, address: 'Cdla. Los Mirtos, calle A', city: 'Pasaje', canton: 'Pasaje', zone: 'Norte', description: 'Casa de una planta con jardín posterior.', status: 'disponible', mode: 'venta', salePrice: 89000, ownerId: 'owner-2', responsibleOfficeId: 'office-pasaje', keyOfficeId: 'office-santa-rosa', bedrooms: 3, bathrooms: 2 }),
    createProperty({ imageIndex: 6, reference: 'INM-007', type: 'villa', area: 285, address: 'Urb. El Bosque, villa 7', city: 'Pasaje', canton: 'Pasaje', zone: 'Este', description: 'Villa con áreas verdes y terraza.', status: 'disponible', mode: 'venta', salePrice: 175000, ownerId: 'owner-1', responsibleOfficeId: 'office-pasaje', keyOfficeId: 'office-pasaje', villaFeatures: { lotArea: 420, development: 'El Bosque', bedrooms: 4, bathrooms: 3, kitchens: 2, equipment: ['Terraza', 'Garaje cubierto'] } }),
    createProperty({ imageIndex: 7, reference: 'INM-008', type: 'departamento', area: 82, address: 'Calle Ochoa León y Azuay', city: 'Pasaje', canton: 'Pasaje', zone: 'Centro', description: 'Departamento de fácil acceso al centro.', status: 'alquilado', mode: 'alquiler', rentPrice: 390, ownerId: 'owner-3', responsibleOfficeId: 'office-pasaje', bedrooms: 2, bathrooms: 1 }),
    createProperty({ imageIndex: 8, reference: 'INM-009', type: 'local-comercial', area: 155, address: 'Av. Azuay y 9 de Mayo', city: 'Pasaje', canton: 'Pasaje', zone: 'Comercial', description: 'Local amplio con dos accesos independientes.', status: 'disponible', mode: 'ambas', salePrice: 142000, rentPrice: 850, ownerId: 'owner-4', responsibleOfficeId: 'office-pasaje', keyOfficeId: 'office-pasaje', commercialFeatures: { accessCount: 2, conditioned: false } }),
    createProperty({ imageIndex: 9, reference: 'INM-010', type: 'casa', area: 132, address: 'Cdla. Las Palmeras, mz. 9', city: 'Santa Rosa', canton: 'Santa Rosa', zone: 'Sur', description: 'Casa cómoda cerca de parques y escuelas.', status: 'disponible', mode: 'alquiler', rentPrice: 430, ownerId: 'owner-5', responsibleOfficeId: 'office-santa-rosa', keyOfficeId: 'office-santa-rosa', bedrooms: 3, bathrooms: 2 }),
    createProperty({ imageIndex: 10, reference: 'INM-011', type: 'villa', area: 310, address: 'Urb. Jardines del Sol, villa 12', city: 'Santa Rosa', canton: 'Santa Rosa', zone: 'Norte', description: 'Villa con parcela amplia y acabados de lujo.', status: 'disponible', mode: 'ambas', salePrice: 225000, rentPrice: 1150, ownerId: 'owner-1', responsibleOfficeId: 'office-santa-rosa', keyOfficeId: 'office-santa-rosa', villaFeatures: { lotArea: 500, development: 'Jardines del Sol', bedrooms: 5, bathrooms: 4, kitchens: 2, equipment: ['Piscina', 'Jardín', 'Bodega'] } }),
    createProperty({ imageIndex: 11, reference: 'INM-012', type: 'oficina', area: 64, address: 'Calle Guayas y Olmedo, piso 2', city: 'Santa Rosa', canton: 'Santa Rosa', zone: 'Centro', description: 'Oficina funcional con baño privado.', status: 'disponible', mode: 'alquiler', rentPrice: 350, ownerId: 'owner-2', responsibleOfficeId: 'office-santa-rosa', keyOfficeId: 'office-santa-rosa' }),
    createProperty({ imageIndex: 12, reference: 'INM-013', type: 'departamento', area: 105, address: 'Av. Ferroviaria y 10 de Agosto', city: 'Machala', canton: 'Machala', zone: 'Oeste', description: 'Departamento con balcón y vista urbana.', status: 'reservado', mode: 'venta', salePrice: 96000, ownerId: 'owner-3', responsibleOfficeId: 'office-machala', bedrooms: 3, bathrooms: 2 }),
    createProperty({ imageIndex: 13, reference: 'INM-014', type: 'local-comercial', area: 88, address: 'Calle Bolívar y Sucre, local 5', city: 'Santa Rosa', canton: 'Santa Rosa', zone: 'Comercial', description: 'Local acondicionado listo para operar.', status: 'disponible', mode: 'alquiler', rentPrice: 610, ownerId: 'owner-4', responsibleOfficeId: 'office-santa-rosa', commercialFeatures: { accessCount: 1, conditioned: true } }),
    createProperty({ imageIndex: 14, reference: 'INM-015', type: 'casa', area: 205, address: 'Urb. San Patricio, mz. 2', city: 'El Guabo', canton: 'El Guabo', zone: 'Norte', description: 'Casa esquinera con patio y estacionamiento.', status: 'disponible', mode: 'ambas', salePrice: 138000, rentPrice: 700, ownerId: 'owner-5', responsibleOfficeId: 'office-machala', keyOfficeId: 'office-machala', bedrooms: 4, bathrooms: 3 }),
  ],
  visits: [
    { id: 'visit-1', propertyId: 'property-1', clientId: 'client-1', date: '2026-12-02', time: '09:00', status: 'programada', comment: 'Interesado en conocer el patio.' },
    { id: 'visit-2', propertyId: 'property-2', clientId: 'client-2', date: '2026-12-02', time: '10:30', status: 'programada', comment: 'Consulta por condiciones del alquiler.' },
    { id: 'visit-3', propertyId: 'property-3', clientId: 'client-3', date: '2026-12-03', time: '11:00', status: 'programada', comment: 'Solicita información de la urbanización.' },
    { id: 'visit-4', propertyId: 'property-4', clientId: 'client-4', date: '2026-11-18', time: '14:00', status: 'completada', comment: 'Buena ubicación; revisará el presupuesto.' },
    { id: 'visit-5', propertyId: 'property-5', clientId: 'client-5', date: '2026-11-19', time: '15:30', status: 'completada', comment: 'Solicitó plano de la oficina.' },
    { id: 'visit-6', propertyId: 'property-6', clientId: 'client-1', date: '2026-12-04', time: '09:30', status: 'programada', comment: 'Visita con su familia.' },
    { id: 'visit-7', propertyId: 'property-7', clientId: 'client-2', date: '2026-11-20', time: '10:00', status: 'completada', comment: 'Le gustó la terraza.' },
    { id: 'visit-8', propertyId: 'property-8', clientId: 'client-3', date: '2026-11-21', time: '13:00', status: 'cancelada', comment: 'El cliente reprogramará.' },
    { id: 'visit-9', propertyId: 'property-9', clientId: 'client-4', date: '2026-12-05', time: '11:30', status: 'programada', comment: 'Interesado en compra o alquiler.' },
    { id: 'visit-10', propertyId: 'property-10', clientId: 'client-5', date: '2026-11-22', time: '16:00', status: 'completada', comment: 'Solicitó confirmar disponibilidad.' },
    { id: 'visit-11', propertyId: 'property-11', clientId: 'client-1', date: '2026-12-06', time: '09:00', status: 'programada', comment: 'Desea revisar los equipos incluidos.' },
    { id: 'visit-12', propertyId: 'property-14', clientId: 'client-2', date: '2026-11-23', time: '12:00', status: 'cancelada', comment: 'No pudo asistir.' },
  ],
};
