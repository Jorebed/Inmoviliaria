import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, Observable } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import {
  AdminDashboard, ApiContract, ApiGuarantee, ApiOccupancy, ApiOffice, ApiOfficeContracts,
  ApiOwner, ApiPayment, ApiProperty, ApiTenant,
} from '../../core/models/full-stack.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { API_URL, AuthService } from '../../core/services/auth.service';

type AdminPane = 'dashboard' | 'properties' | 'tenants' | 'contracts' | 'payments' | 'guarantees' | 'reports';
type ReportType = 'properties' | 'expiring' | 'overdue' | 'income' | 'tenant-payments' | 'property-history' | 'office-contracts' | 'guarantees' | 'occupancy';
type ReportCell = string | number | null;
type ReportRow = Record<string, ReportCell>;
interface ReportColumn { key: string; label: string; }

@Component({
  standalone: true,
  selector: 'app-back-office',
  imports: [
    CommonModule, CurrencyPipe, DatePipe, ReactiveFormsModule,
    MatButtonModule, MatCardModule, MatDatepickerModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatNativeDateModule, MatProgressBarModule,
    MatSelectModule, MatSidenavModule, MatSnackBarModule, MatTableModule, MatToolbarModule,
  ],
  templateUrl: './back-office.component.html',
  styleUrl: './back-office.component.scss',
})
export class BackOfficeComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AdminApiService);
  private readonly snack = inject(MatSnackBar);
  readonly auth = inject(AuthService);
  readonly busy = signal(false);
  readonly pane = signal<AdminPane>('dashboard');
  readonly dashboard = signal<AdminDashboard | null>(null);
  readonly properties = signal<ApiProperty[]>([]);
  readonly tenants = signal<ApiTenant[]>([]);
  readonly owners = signal<ApiOwner[]>([]);
  readonly offices = signal<ApiOffice[]>([]);
  readonly contracts = signal<ApiContract[]>([]);
  readonly payments = signal<ApiPayment[]>([]);
  readonly guarantees = signal<ApiGuarantee[]>([]);
  readonly reportRows = signal<ReportRow[]>([]);
  readonly reportColumns = signal<ReportColumn[]>([]);
  imagePropertyId = '';
  editingPropertyId = '';
  editingTenantId = '';
  editingContractId = '';
  renewalContractId = '';

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
  });
  readonly propertyForm = this.fb.nonNullable.group({
    reference: ['', Validators.required],
    type: ['casa', Validators.required],
    area: [1, [Validators.required, Validators.min(0.01)]],
    address: ['', Validators.required],
    city: ['', Validators.required],
    canton: ['', Validators.required],
    zone: ['', Validators.required],
    description: ['', Validators.required],
    status: ['disponible', Validators.required],
    mode: ['alquiler' as 'venta' | 'alquiler' | 'ambas', Validators.required],
    salePrice: [0, Validators.min(0)],
    rentPrice: [0, Validators.min(0)],
    ownerId: ['', Validators.required],
    officeId: ['', Validators.required],
  });
  readonly tenantForm = this.fb.nonNullable.group({
    identification: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(13)]],
    name: ['', Validators.required],
    phone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    address: ['', Validators.required],
    occupation: ['', Validators.required],
    references: [''],
    status: ['activo', Validators.required],
  });
  readonly contractForm = this.fb.nonNullable.group({
    code: ['', Validators.required],
    propertyId: ['', Validators.required],
    ownerId: ['', Validators.required],
    tenantId: ['', Validators.required],
    officeId: ['', Validators.required],
    startDate: [new Date(), Validators.required],
    endDate: [new Date(), Validators.required],
    monthlyRent: [0, [Validators.required, Validators.min(0.01)]],
    deposit: [0, [Validators.required, Validators.min(0)]],
    dueDay: [5, [Validators.required, Validators.min(1), Validators.max(28)]],
    conditions: ['', Validators.required],
    observations: [''],
  });
  readonly renewalForm = this.fb.nonNullable.group({
    endDate: [this.today(), Validators.required],
    monthlyRent: [0, [Validators.required, Validators.min(0.01)]],
  });
  readonly paymentForm = this.fb.nonNullable.group({
    contractId: ['', Validators.required],
    period: ['', [Validators.required, Validators.pattern(/^\d{4}-(0[1-9]|1[0-2])$/)]],
    dueDate: ['', Validators.required],
    monthlyAmount: [0, [Validators.required, Validators.min(0.01)]],
    paidAmount: [0, [Validators.required, Validators.min(0)]],
    method: ['transferencia', Validators.required],
    paidAt: [''],
    proof: [''],
    observations: [''],
  });
  readonly receiptForm = this.fb.nonNullable.group({
    paymentId: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    method: ['transferencia', Validators.required],
    proof: [''],
    observations: [''],
  });
  readonly reportForm = this.fb.nonNullable.group({
    type: ['properties' as ReportType, Validators.required],
    city: [''],
    status: [''],
    from: [this.reportFromDefault(), Validators.required],
    to: [this.today(), Validators.required],
    tenantId: [''],
    propertyId: [''],
  });
  readonly guaranteeForm = this.fb.nonNullable.group({
    guaranteeId: ['', Validators.required],
    type: ['devolucion' as 'devolucion' | 'descuento', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    date: [this.today(), Validators.required],
    justification: ['', [Validators.required, Validators.minLength(3)]],
  });
  readonly loginError = signal('');
  readonly role = () => this.auth.session?.role ?? '';
  readonly propertyColumns = ['reference', 'type', 'city', 'status', 'owner', 'office', 'actions'];
  readonly contractColumns = ['code', 'property', 'tenant', 'period', 'rent', 'status', 'actions'];
  readonly paymentColumns = ['code', 'period', 'tenant', 'amount', 'balance', 'status', 'actions'];

  constructor() {
    if (this.auth.token) this.refresh();
  }

  createProperty(): void {
    if (this.propertyForm.invalid) return;
    const form = this.propertyForm.getRawValue();
    if ((form.mode === 'venta' && form.salePrice <= 0) ||
      (form.mode === 'alquiler' && form.rentPrice <= 0) ||
      (form.mode === 'ambas' && (form.salePrice <= 0 || form.rentPrice <= 0))) {
      this.notify('Completa los precios requeridos según la modalidad.', true);
      return;
    }
    this.busy.set(true);
    const request = {
      ...form,
      salePrice: form.mode === 'alquiler' ? null : form.salePrice,
      rentPrice: form.mode === 'venta' ? null : form.rentPrice,
    };
    const operation = this.editingPropertyId
      ? this.api.updateProperty(this.editingPropertyId, request)
      : this.api.createProperty(request);
    operation.subscribe({
      next: () => {
        this.editingPropertyId = '';
        this.propertyForm.reset({
          reference: '', type: 'casa', area: 1, address: '', city: '', canton: '',
          zone: '', description: '', status: 'disponible', mode: 'alquiler',
          salePrice: 0, rentPrice: 0, ownerId: '', officeId: '',
        });
        this.notify('Inmueble guardado en PostgreSQL.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  editProperty(property: ApiProperty): void {
    this.editingPropertyId = property.id;
    this.propertyForm.reset({
      reference: property.reference,
      type: property.type,
      area: Number(property.area),
      address: property.address,
      city: property.city,
      canton: property.canton,
      zone: property.zone,
      description: property.description,
      status: property.status,
      mode: property.mode,
      salePrice: Number(property.salePrice ?? 0),
      rentPrice: Number(property.rentPrice ?? 0),
      ownerId: property.owner.id,
      officeId: property.office.id,
    });
  }

  cancelPropertyEdit(): void {
    this.editingPropertyId = '';
    this.propertyForm.reset({
      reference: '', type: 'casa', area: 1, address: '', city: '', canton: '',
      zone: '', description: '', status: 'disponible', mode: 'alquiler',
      salePrice: 0, rentPrice: 0, ownerId: '', officeId: '',
    });
  }

  deleteProperty(property: ApiProperty): void {
    if (!window.confirm(`¿Eliminar el inmueble ${property.reference}?`)) return;
    this.busy.set(true);
    this.api.deleteProperty(property.id).subscribe({
      next: () => {
        this.notify('Inmueble eliminado.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  login(): void {
    if (this.loginForm.invalid) return;
    this.busy.set(true);
    this.loginError.set('');
    const { email, password } = this.loginForm.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        if (this.auth.session?.role === 'arrendatario') this.pane.set('contracts');
        this.refresh();
      },
      error: (error: unknown) => {
        this.loginError.set(this.errorMessage(error));
        this.busy.set(false);
      },
    });
  }

  logout(): void {
    this.auth.logout();
    this.dashboard.set(null);
    this.pane.set('dashboard');
  }

  refresh(): void {
    this.busy.set(true);
    if (this.role() === 'arrendatario') {
      forkJoin({ contracts: this.api.contracts(), payments: this.api.payments() }).subscribe({
        next: (data) => {
          this.contracts.set(data.contracts);
          this.payments.set(data.payments);
          this.busy.set(false);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          if (error instanceof HttpErrorResponse && error.status === 401) this.logout();
          this.notify(this.errorMessage(error), true);
        },
      });
      return;
    }
    forkJoin({
      dashboard: this.api.dashboard(),
      properties: this.api.properties(),
      tenants: this.api.tenants(),
      owners: this.api.owners(),
      offices: this.api.offices(),
      contracts: this.api.contracts(),
      payments: this.api.payments(),
      guarantees: this.api.guarantees(),
    }).subscribe({
      next: (data) => {
        this.dashboard.set(data.dashboard);
        this.properties.set(data.properties.items);
        this.tenants.set(data.tenants);
        this.owners.set(data.owners);
        this.offices.set(data.offices);
        this.contracts.set(data.contracts);
        this.payments.set(data.payments);
        this.guarantees.set(data.guarantees);
        this.busy.set(false);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        if (error instanceof HttpErrorResponse && error.status === 401) this.logout();
        this.notify(this.errorMessage(error), true);
      },
    });
  }

  setPane(pane: AdminPane): void {
    this.pane.set(pane);
    if (pane === 'reports') this.loadReport();
  }

  createTenant(): void {
    if (this.tenantForm.invalid) return;
    this.busy.set(true);
    const form = this.tenantForm.getRawValue();
    const input = {
      ...form,
      references: form.references.split(/\r?\n/).map((reference) => reference.trim()).filter(Boolean),
    };
    const request = this.editingTenantId
      ? this.api.updateTenant(this.editingTenantId, input)
      : this.api.createTenant(input);
    request.subscribe({
      next: () => {
        this.editingTenantId = '';
        this.resetTenantForm();
        this.notify('Arrendatario guardado.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  editTenant(tenant: ApiTenant): void {
    if (!this.canManage()) return;
    this.editingTenantId = tenant.id;
    this.tenantForm.reset({
      identification: tenant.identification,
      name: tenant.name,
      phone: tenant.phone,
      email: tenant.email,
      address: tenant.address,
      occupation: tenant.occupation,
      references: (tenant.references ?? []).join('\n'),
      status: tenant.status,
    });
  }

  cancelTenantEdit(): void {
    this.editingTenantId = '';
    this.resetTenantForm();
  }

  createContract(): void {
    if (this.contractForm.invalid) return;
    const form = this.contractForm.getRawValue();
    const startDate = this.dateIso(form.startDate);
    const endDate = this.dateIso(form.endDate);
    if (endDate <= startDate) {
      this.notify('La fecha final debe ser posterior a la fecha inicial.', true);
      return;
    }
    this.busy.set(true);
    const request = {
      code: form.code,
      property: form.propertyId,
      owner: form.ownerId,
      tenant: form.tenantId,
      office: form.officeId,
      startDate,
      endDate,
      monthlyRent: form.monthlyRent,
      deposit: form.deposit,
      dueDay: form.dueDay,
      conditions: form.conditions,
      observations: form.observations,
      status: 'pendiente',
    };
    const operation = this.editingContractId
      ? this.api.updateContract(this.editingContractId, request)
      : this.api.createContract(request);
    operation.subscribe({
      next: () => {
        this.editingContractId = '';
        this.resetContractForm();
        this.notify('Contrato guardado.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  editContract(contract: ApiContract): void {
    if (contract.status !== 'pendiente') return;
    this.editingContractId = contract.id;
    this.contractForm.reset({
      code: contract.code,
      propertyId: contract.property.id,
      ownerId: contract.owner.id,
      tenantId: contract.tenant.id,
      officeId: contract.office.id,
      startDate: new Date(`${contract.startDate}T00:00:00`),
      endDate: new Date(`${contract.endDate}T00:00:00`),
      monthlyRent: Number(contract.monthlyRent),
      deposit: Number(contract.deposit),
      dueDay: contract.dueDay,
      conditions: contract.conditions ?? '',
      observations: contract.observations ?? '',
    });
  }

  cancelContractEdit(): void {
    this.editingContractId = '';
    this.resetContractForm();
  }

  beginRenewal(contract: ApiContract): void {
    this.renewalContractId = contract.id;
    const nextDay = new Date(`${contract.endDate}T00:00:00`);
    nextDay.setDate(nextDay.getDate() + 1);
    this.renewalForm.reset({ endDate: this.dateIso(nextDay), monthlyRent: Number(contract.monthlyRent) });
  }

  renewContract(): void {
    if (!this.renewalContractId || this.renewalForm.invalid) return;
    const form = this.renewalForm.getRawValue();
    const contract = this.contracts().find((item) => item.id === this.renewalContractId);
    if (!contract || form.endDate <= contract.endDate) {
      this.notify('La fecha de renovación debe ser posterior al vencimiento actual.', true);
      return;
    }
    this.busy.set(true);
    this.api.renewContract(contract.id, form.endDate, form.monthlyRent).subscribe({
      next: () => {
        this.renewalContractId = '';
        this.notify('Contrato renovado.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  createPayment(): void {
    if (this.paymentForm.invalid) return;
    const form = this.paymentForm.getRawValue();
    this.busy.set(true);
    this.api.createPayment({
      contract: form.contractId, period: form.period, dueDate: form.dueDate,
      monthlyAmount: form.monthlyAmount, paidAmount: form.paidAmount, method: form.method,
      paidAt: form.paidAt || undefined, proof: form.proof || undefined, observations: form.observations,
    }).subscribe({
      next: () => {
        this.notify('Obligación de pago registrada.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  registerReceipt(): void {
    if (this.receiptForm.invalid) return;
    const form = this.receiptForm.getRawValue();
    this.busy.set(true);
    this.api.registerPayment(form.paymentId, {
      amount: form.amount,
      method: form.method,
      proof: form.proof || undefined,
      observations: form.observations || undefined,
    }).subscribe({
      next: () => {
        this.notify('Abono aplicado correctamente.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  moveGuarantee(): void {
    if (this.guaranteeForm.invalid) return;
    const form = this.guaranteeForm.getRawValue();
    this.busy.set(true);
    this.api.moveGuarantee(form.guaranteeId, {
      type: form.type, amount: form.amount, date: form.date, justification: form.justification,
    }).subscribe({
      next: () => {
        this.notify('Movimiento de garantía registrado.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  transition(contract: ApiContract, action: 'activate' | 'finish' | 'cancel'): void {
    const label = { activate: 'activar', finish: 'finalizar', cancel: 'cancelar' }[action];
    if (!window.confirm(`¿Deseas ${label} el contrato ${contract.code}?`)) return;
    this.busy.set(true);
    const request = action === 'activate' ? this.api.activateContract(contract.id)
      : action === 'finish' ? this.api.finishContract(contract.id) : this.api.cancelContract(contract.id);
    request.subscribe({
      next: () => {
        this.notify(`Contrato ${label === 'activar' ? 'activado' : label === 'finalizar' ? 'finalizado' : 'cancelado'}.`);
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  loadReport(): void {
    this.runReport();
  }

  runReport(): void {
    const form = this.reportForm.getRawValue();
    const dateColumns = [
      { key: 'code', label: 'Código' },
      { key: 'tenant', label: 'Arrendatario' },
      { key: 'property', label: 'Inmueble' },
      { key: 'period', label: 'Período' },
      { key: 'dueDate', label: 'Vencimiento' },
      { key: 'amount', label: 'Valor' },
      { key: 'paid', label: 'Abonado' },
      { key: 'balance', label: 'Saldo' },
      { key: 'status', label: 'Estado' },
    ];
    this.busy.set(true);

    switch (form.type) {
      case 'properties':
        this.loadReportResult(this.api.report(form.city, form.status), [
          { key: 'reference', label: 'Referencia' }, { key: 'type', label: 'Tipo' },
          { key: 'city', label: 'Ciudad' }, { key: 'status', label: 'Estado' },
          { key: 'rent', label: 'Canon mensual' }, { key: 'owner', label: 'Propietario' },
          { key: 'office', label: 'Oficina' },
        ], (item) => ({
          reference: item.reference, type: item.type, city: item.city, status: item.status,
          rent: item.rentPrice ?? 0, owner: item.owner.name, office: item.office.name,
        }));
        return;
      case 'expiring':
        this.loadReportResult(this.api.expiringContracts(30), [
          { key: 'code', label: 'Contrato' }, { key: 'property', label: 'Inmueble' },
          { key: 'tenant', label: 'Arrendatario' }, { key: 'endDate', label: 'Vencimiento' },
          { key: 'rent', label: 'Canon mensual' }, { key: 'status', label: 'Estado' },
        ], (item) => ({
          code: item.code, property: item.property.reference, tenant: item.tenant.name,
          endDate: item.endDate, rent: item.monthlyRent, status: item.status,
        }));
        return;
      case 'overdue':
        this.loadReportResult(this.api.overdueReport(), dateColumns, (item) => ({
          code: item.code, tenant: item.contract.tenant.name, property: item.contract.property.reference,
          period: item.period, dueDate: item.dueDate, amount: item.monthlyAmount,
          paid: item.paidAmount, balance: item.balance, status: item.status,
        }));
        return;
      case 'income':
        if (!form.from || !form.to || form.from > form.to) {
          this.busy.set(false);
          this.notify('Indica un período válido para consultar ingresos.', true);
          return;
        }
        this.loadReportResult(this.api.incomeReport(form.from.slice(0, 7), form.to.slice(0, 7)), dateColumns, (item) => ({
          code: item.code, tenant: item.contract.tenant.name, property: item.contract.property.reference,
          period: item.period, dueDate: item.dueDate, amount: item.monthlyAmount,
          paid: item.paidAmount, balance: item.balance, status: item.status,
        }));
        return;
      case 'tenant-payments':
        if (!form.tenantId) {
          this.busy.set(false);
          this.notify('Selecciona un arrendatario para consultar su cuenta.', true);
          return;
        }
        this.loadReportResult(this.api.tenantPayments(form.tenantId), dateColumns, (item) => ({
          code: item.code, tenant: item.contract.tenant.name, property: item.contract.property.reference,
          period: item.period, dueDate: item.dueDate, amount: item.monthlyAmount,
          paid: item.paidAmount, balance: item.balance, status: item.status,
        }));
        return;
      case 'property-history':
        if (!form.propertyId) {
          this.busy.set(false);
          this.notify('Selecciona un inmueble para consultar su historial.', true);
          return;
        }
        this.loadReportResult(this.api.propertyContracts(form.propertyId), [
          { key: 'code', label: 'Contrato' }, { key: 'tenant', label: 'Arrendatario' },
          { key: 'startDate', label: 'Inicio' }, { key: 'endDate', label: 'Fin' },
          { key: 'rent', label: 'Canon mensual' }, { key: 'payments', label: 'Obligaciones' },
          { key: 'collected', label: 'Recaudado' }, { key: 'status', label: 'Estado' },
        ], (item) => {
          const record = item as ApiContract & { payments?: ApiPayment[] };
          return {
            code: record.code, tenant: record.tenant.name, startDate: record.startDate,
            endDate: record.endDate, rent: record.monthlyRent,
            payments: record.payments?.length ?? 0,
            collected: record.payments?.reduce((total, payment) => total + Number(payment.paidAmount), 0) ?? 0,
            status: record.status,
          };
        });
        return;
      case 'office-contracts':
        this.loadReportResult(this.api.officeActiveContracts(), [
          { key: 'office', label: 'Oficina' }, { key: 'contracts', label: 'Contratos activos' },
        ], (item) => ({ office: item.officeName, contracts: Number(item.activeContracts) }));
        return;
      case 'guarantees':
        this.loadReportResult(this.api.guarantees(true), [
          { key: 'contract', label: 'Contrato' }, { key: 'tenant', label: 'Arrendatario' },
          { key: 'received', label: 'Garantía recibida' }, { key: 'balance', label: 'Saldo por devolver' },
          { key: 'movements', label: 'Movimientos' },
        ], (item) => ({
          contract: item.contract.code, tenant: item.contract.tenant.name,
          received: item.receivedAmount, balance: item.balanceToReturn,
          movements: (item.movements ?? []).map((movement) => `${movement.type}: ${movement.amount} (${movement.date})`).join('; ') || '—',
        }));
        return;
      case 'occupancy':
        if (!form.from || !form.to || form.from > form.to) {
          this.busy.set(false);
          this.notify('Indica un intervalo válido para consultar la ocupación.', true);
          return;
        }
        this.loadReportResult(this.api.occupancyReport(form.from, form.to), [
          { key: 'reference', label: 'Referencia' }, { key: 'type', label: 'Tipo' },
          { key: 'city', label: 'Ciudad' }, { key: 'occupiedDays', label: 'Días ocupados' },
          { key: 'periodDays', label: 'Días del período' }, { key: 'occupancyRate', label: 'Ocupación (%)' },
        ], (item: ApiOccupancy) => ({
          reference: item.reference, type: item.type, city: item.city,
          occupiedDays: item.occupiedDays, periodDays: item.periodDays,
          occupancyRate: item.occupancyRate,
        }));
    }
  }

  get reportCities(): string[] {
    return [...new Set(this.properties().map((property) => property.city))].sort();
  }

  get reportTitle(): string {
    const titles: Record<ReportType, string> = {
      properties: 'Resumen de inmuebles',
      expiring: 'Contratos por vencer (30 días)',
      overdue: 'Pagos vencidos',
      income: 'Ingresos y pagos por período',
      'tenant-payments': 'Cuenta del arrendatario',
      'property-history': 'Historial contractual del inmueble',
      'office-contracts': 'Operaciones por oficina',
      guarantees: 'Garantías pendientes',
      occupancy: 'Ocupación por inmueble y período',
    };
    return titles[this.reportForm.controls.type.value];
  }

  incomeBarWidth(value: number): number {
    const maximum = Math.max(1, ...((this.dashboard()?.monthlyIncome ?? []).map((item) => item.value)));
    return Math.max(0, Math.min(100, value / maximum * 100));
  }

  uploadSelectedImage(event: Event): void {
    const property = this.properties().find((item) => item.id === this.imagePropertyId);
    if (property) this.uploadImage(property, event);
  }

  selectedImageProperty(): ApiProperty | undefined {
    return this.properties().find((item) => item.id === this.imagePropertyId);
  }

  imageUrl(url: string): string {
    return url.startsWith('http') ? url : `${API_URL.replace(/\/api\/?$/, '')}${url}`;
  }

  setMainImage(property: ApiProperty, url: string): void {
    this.busy.set(true);
    this.api.setMainImage(property.id, url).subscribe({
      next: () => { this.notify('Fotografía principal actualizada.'); this.refresh(); },
      error: (error: unknown) => this.fail(error),
    });
  }

  deleteGalleryImage(property: ApiProperty, url: string): void {
    if (!window.confirm('¿Eliminar esta fotografía de la galería?')) return;
    this.busy.set(true);
    this.api.deleteImage(property.id, url).subscribe({
      next: () => { this.notify('Fotografía eliminada.'); this.refresh(); },
      error: (error: unknown) => this.fail(error),
    });
  }

  exportReport(): void {
    const columns = this.reportColumns();
    const csv = [
      columns.map((column) => column.label),
      ...this.reportRows().map((row) => columns.map((column) => String(row[column.key] ?? ''))),
    ].map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `reporte-inmobiliaria-${this.reportForm.controls.type.value}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
  }

  printReport(): void {
    window.print();
  }

  uploadImage(property: ApiProperty, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.busy.set(true);
    this.api.uploadImage(property.id, file, property.mainImage === '/property-placeholder.svg').subscribe({
      next: () => {
        this.notify('Imagen cargada.');
        this.refresh();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  canManage(): boolean { return this.role() === 'administrador'; }
  canEditProperties(): boolean { return this.role() === 'administrador' || this.role() === 'agente'; }
  private today(): string { return new Date().toISOString().slice(0, 10); }
  private reportFromDefault(): string {
    const date = new Date();
    date.setMonth(date.getMonth() - 5);
    date.setDate(1);
    return this.dateIso(date);
  }
  private resetTenantForm(): void {
    this.tenantForm.reset({
      identification: '', name: '', phone: '', email: '', address: '',
      occupation: '', references: '', status: 'activo',
    });
  }
  private resetContractForm(): void {
    this.contractForm.reset({
      code: '', propertyId: '', ownerId: '', tenantId: '', officeId: '',
      startDate: new Date(), endDate: new Date(), monthlyRent: 0, deposit: 0,
      dueDay: 5, conditions: '', observations: '',
    });
  }
  private loadReportResult<T>(
    request: Observable<T[]>,
    columns: ReportColumn[],
    transform: (item: T) => ReportRow,
  ): void {
    request.subscribe({
      next: (items) => {
        this.reportColumns.set(columns);
        this.reportRows.set(items.map(transform));
        this.busy.set(false);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.notify(this.errorMessage(error), true);
      },
    });
  }
  private dateIso(value: string | Date): string {
    const date = value instanceof Date ? value : new Date(value);
    return date.toISOString().slice(0, 10);
  }
  private fail(error: unknown): void { this.busy.set(false); this.notify(this.errorMessage(error), true); }
  private notify(message: string, error = false): void {
    this.snack.open(message, 'Cerrar', { duration: 5000, panelClass: error ? ['error-snackbar'] : [] });
  }
  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return Array.isArray(message) ? message.join(' · ') : typeof message === 'string' ? message : `Error de API (${error.status}).`;
    }
    return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
  }
}
