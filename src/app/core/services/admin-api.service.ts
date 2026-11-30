import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  AdminDashboard, ApiContract, ApiGuarantee, ApiOccupancy, ApiOffice, ApiOfficeContracts,
  ApiOwner, ApiPayment, ApiProperty, ApiTenant,
} from '../models/full-stack.models';
import { API_URL } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  dashboard() { return this.http.get<AdminDashboard>(`${API_URL}/dashboard`); }
  properties() {
    return this.http.get<{ items: ApiProperty[]; total: number }>(`${API_URL}/properties`, {
      params: new HttpParams().set('page', '1').set('limit', '100'),
    });
  }
  tenants() { return this.http.get<ApiTenant[]>(`${API_URL}/tenants`); }
  owners() { return this.http.get<ApiOwner[]>(`${API_URL}/owners`); }
  offices() { return this.http.get<ApiOffice[]>(`${API_URL}/offices`); }
  contracts(status = '') {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<ApiContract[]>(`${API_URL}/contracts`, { params });
  }
  expiringContracts(days = 30) {
    return this.http.get<ApiContract[]>(`${API_URL}/contracts`, {
      params: new HttpParams().set('expiringInDays', days),
    });
  }
  payments(status = '') {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    return this.http.get<ApiPayment[]>(`${API_URL}/payments`, { params });
  }
  guarantees(pending = false) {
    const params = pending ? new HttpParams().set('pending', 'true') : undefined;
    return this.http.get<ApiGuarantee[]>(`${API_URL}/guarantees`, { params });
  }

  createTenant(input: Record<string, unknown>) {
    return this.http.post<ApiTenant>(`${API_URL}/tenants`, input);
  }
  updateTenant(id: string, input: Record<string, unknown>) {
    return this.http.put<ApiTenant>(`${API_URL}/tenants/${id}`, input);
  }
  createProperty(input: Record<string, unknown>) {
    return this.http.post<ApiProperty>(`${API_URL}/properties`, input);
  }
  updateProperty(id: string, input: Record<string, unknown>) {
    return this.http.put<ApiProperty>(`${API_URL}/properties/${id}`, input);
  }
  deleteProperty(id: string) {
    return this.http.delete<void>(`${API_URL}/properties/${id}`);
  }
  createContract(input: Record<string, unknown>) {
    return this.http.post<ApiContract>(`${API_URL}/contracts`, input);
  }
  updateContract(id: string, input: Record<string, unknown>) {
    return this.http.put<ApiContract>(`${API_URL}/contracts/${id}`, input);
  }
  renewContract(id: string, endDate: string, monthlyRent?: number) {
    return this.http.patch<ApiContract>(`${API_URL}/contracts/${id}/renew`, {
      endDate,
      ...(monthlyRent === undefined ? {} : { monthlyRent }),
    });
  }
  activateContract(id: string) { return this.http.patch(`${API_URL}/contracts/${id}/activate`, {}); }
  finishContract(id: string) { return this.http.patch(`${API_URL}/contracts/${id}/finish`, {}); }
  cancelContract(id: string) { return this.http.patch(`${API_URL}/contracts/${id}/cancel`, {}); }
  createPayment(input: Record<string, unknown>) {
    return this.http.post<ApiPayment>(`${API_URL}/payments`, input);
  }
  registerPayment(id: string, input: { amount: number; method: string; proof?: string; observations?: string }) {
    return this.http.patch(`${API_URL}/payments/${id}/abonos`, input);
  }
  moveGuarantee(id: string, input: Record<string, unknown>) {
    return this.http.post(`${API_URL}/guarantees/${id}/movements`, input);
  }
  uploadImage(propertyId: string, file: File, main: boolean) {
    const body = new FormData();
    body.append('image', file);
    return this.http.post(`${API_URL}/properties/${propertyId}/images?main=${main}`, body);
  }
  setMainImage(propertyId: string, url: string) {
    return this.http.patch(`${API_URL}/properties/${propertyId}/images/main`, { url });
  }
  deleteImage(propertyId: string, url: string) {
    return this.http.delete(`${API_URL}/properties/${propertyId}/images`, {
      params: new HttpParams().set('url', url),
    });
  }
  report(city = '', status = '') {
    let params = new HttpParams();
    if (city) params = params.set('city', city);
    if (status) params = params.set('status', status);
    return this.http.get<ApiProperty[]>(`${API_URL}/reports/summary`, { params });
  }
  overdueReport() { return this.http.get<ApiPayment[]>(`${API_URL}/reports/overdue`); }
  incomeReport(from: string, to: string) {
    return this.http.get<ApiPayment[]>(`${API_URL}/reports/income`, {
      params: new HttpParams().set('from', from).set('to', to),
    });
  }
  tenantPayments(tenantId: string) {
    return this.http.get<ApiPayment[]>(`${API_URL}/reports/tenants/${tenantId}/payments`);
  }
  propertyContracts(propertyId: string) {
    return this.http.get<ApiContract[]>(`${API_URL}/reports/properties/${propertyId}/contracts`);
  }
  officeActiveContracts() {
    return this.http.get<ApiOfficeContracts[]>(`${API_URL}/reports/offices/active-contracts`);
  }
  occupancyReport(from: string, to: string) {
    return this.http.get<ApiOccupancy[]>(`${API_URL}/reports/occupancy`, {
      params: new HttpParams().set('from', from).set('to', to),
    });
  }
}
