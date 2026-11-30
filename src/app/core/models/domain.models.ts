export type PropertyType =
  | 'casa'
  | 'departamento'
  | 'villa'
  | 'local-comercial'
  | 'oficina';

export type ListingMode = 'venta' | 'alquiler' | 'ambas';

export type PropertyStatus = 'disponible' | 'reservado' | 'vendido' | 'alquilado';

export type VisitStatus = 'programada' | 'completada' | 'cancelada';

export interface Owner {
  id: string;
  identification: string;
  name: string;
  phone: string;
  email: string;
}

export interface Office {
  id: string;
  name: string;
  canton: string;
  address: string;
  phone: string;
}

export interface VillaFeatures {
  lotArea: number;
  development: string;
  bedrooms: number;
  bathrooms: number;
  kitchens: number;
  equipment: string[];
}

export interface CommercialFeatures {
  accessCount: number;
  conditioned: boolean;
}

export interface Property {
  id: string;
  reference: string;
  type: PropertyType;
  area: number;
  address: string;
  city: string;
  canton: string;
  zone: string;
  description: string;
  status: PropertyStatus;
  mode: ListingMode;
  salePrice?: number;
  rentPrice?: number;
  ownerId: string;
  responsibleOfficeId: string;
  keyOfficeId?: string;
  mainImage: string;
  gallery: string[];
  bedrooms?: number;
  bathrooms?: number;
  villaFeatures?: VillaFeatures;
  commercialFeatures?: CommercialFeatures;
}

export interface Client {
  id: string;
  identification: string;
  name: string;
  phone: string;
  email: string;
}

export interface Visit {
  id: string;
  propertyId: string;
  clientId: string;
  date: string;
  time: string;
  status: VisitStatus;
  comment: string;
}

export interface RealEstateData {
  properties: Property[];
  owners: Owner[];
  offices: Office[];
  clients: Client[];
  visits: Visit[];
}
