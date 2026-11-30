export type AdminRole = 'administrador' | 'agente' | 'arrendatario';

export interface AuthSession {
  accessToken: string;
  user: { id: string; email: string; role: AdminRole; tenantId: string | null };
}

export interface ApiOffice {
  id: string;
  name: string;
  city: string;
  canton: string;
  address: string;
  phone: string;
}

export interface ApiOwner {
  id: string;
  identification: string;
  name: string;
  phone: string;
  email: string;
}

export interface ApiProperty {
  id: string;
  reference: string;
  type: string;
  area: number;
  address: string;
  city: string;
  canton: string;
  zone: string;
  description: string;
  status: string;
  mode: 'venta' | 'alquiler' | 'ambas';
  salePrice: number | null;
  rentPrice: number | null;
  mainImage: string;
  gallery?: string[];
  owner: ApiOwner;
  office: ApiOffice;
}

export interface ApiTenant {
  id: string;
  identification: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  occupation: string;
  references?: string[];
  status: string;
}

export interface ApiContract {
  id: string;
  code: string;
  property: ApiProperty;
  owner: ApiOwner;
  tenant: ApiTenant;
  office: ApiOffice;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  dueDay: number;
  conditions?: string;
  observations?: string;
  status: string;
}

export interface ApiPayment {
  id: string;
  code: string;
  period: string;
  dueDate: string;
  paidAt?: string | null;
  monthlyAmount: number;
  paidAmount: number;
  balance: number;
  status: string;
  method: string | null;
  proof?: string | null;
  observations?: string;
  contract: ApiContract;
}

export interface ApiGuaranteeMovement {
  id: string;
  type: 'descuento' | 'devolucion';
  amount: number;
  justification: string;
  date: string;
}

export interface ApiGuarantee {
  id: string;
  receivedAmount: number;
  balanceToReturn: number;
  status: string;
  contract: ApiContract;
  movements?: ApiGuaranteeMovement[];
}

export interface ApiOccupancy {
  propertyId: string;
  reference: string;
  type: string;
  city: string;
  status: string;
  occupiedDays: number;
  periodDays: number;
  occupancyRate: number;
}

export interface ApiOfficeContracts {
  officeId: string;
  officeName: string;
  activeContracts: string | number;
}

export interface AdminDashboard {
  totalProperties: number;
  availableProperties: number;
  rentedProperties: number;
  occupancyRate: number;
  activeContracts: number;
  expiringContracts: number;
  monthlyIncome: { period: string; value: number }[];
  pendingPayments: number;
  overduePayments: number;
  guaranteesToReturn: number;
  propertiesByStatus: { label: string; count: number }[];
  contractsByCity: { label: string; count: number }[];
  collectedVsPending: { collected: number; pending: number };
  rentedByOffice: { label: string; count: number }[];
}
