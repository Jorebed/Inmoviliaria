import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import {
  ClientEntity,
  GuaranteeEntity,
  GuaranteeMovementEntity,
  OfficeEntity,
  OwnerEntity,
  PaymentEntity,
  PropertyEntity,
  RentalContractEntity,
  TenantEntity,
  UserEntity,
  VisitEntity,
} from './domain.entity';

@Injectable()
export class DomainService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(PropertyEntity) private readonly properties: Repository<PropertyEntity>,
    @InjectRepository(OfficeEntity) private readonly offices: Repository<OfficeEntity>,
    @InjectRepository(OwnerEntity) private readonly owners: Repository<OwnerEntity>,
    @InjectRepository(ClientEntity) private readonly clients: Repository<ClientEntity>,
    @InjectRepository(VisitEntity) private readonly visits: Repository<VisitEntity>,
    @InjectRepository(TenantEntity) private readonly tenants: Repository<TenantEntity>,
    @InjectRepository(RentalContractEntity) private readonly contracts: Repository<RentalContractEntity>,
    @InjectRepository(PaymentEntity) private readonly payments: Repository<PaymentEntity>,
    @InjectRepository(GuaranteeEntity) private readonly guarantees: Repository<GuaranteeEntity>,
    @InjectRepository(GuaranteeMovementEntity) private readonly movements: Repository<GuaranteeMovementEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
  ) {}

  async authenticate(email: string, password: string): Promise<UserEntity> {
    const user = await this.users.findOne({ where: { email: email.toLowerCase(), active: true }, relations: { tenant: true } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new NotFoundException('Correo o contraseña incorrectos.');
    return user;
  }

  async listProperties(query: Record<string, string>) {
    if (query.mode && !['venta', 'alquiler', 'ambas'].includes(query.mode)) {
      throw new BadRequestException('La modalidad solicitada no es válida.');
    }
    for (const key of ['minArea', 'maxArea', 'minPrice', 'maxPrice'] as const) {
      if (query[key] && (!Number.isFinite(Number(query[key])) || Number(query[key]) < 0)) {
        throw new BadRequestException(`El filtro ${key} debe ser un número no negativo.`);
      }
    }
    if (query.minArea && query.maxArea && Number(query.minArea) > Number(query.maxArea)) {
      throw new BadRequestException('La superficie mínima no puede superar la máxima.');
    }
    if (query.minPrice && query.maxPrice && Number(query.minPrice) > Number(query.maxPrice)) {
      throw new BadRequestException('El precio mínimo no puede superar el máximo.');
    }
    const builder = this.properties.createQueryBuilder('property')
      .leftJoinAndSelect('property.owner', 'owner')
      .leftJoinAndSelect('property.office', 'office')
      .leftJoinAndSelect('property.keyOffice', 'keyOffice');
    for (const key of ['city', 'canton', 'zone', 'type', 'mode', 'status'] as const) {
      if (query[key]) builder.andWhere(`property.${key} = :${key}`, { [key]: query[key] });
    }
    if (query.minArea) builder.andWhere('property.area >= :minArea', { minArea: Number(query.minArea) });
    if (query.maxArea) builder.andWhere('property.area <= :maxArea', { maxArea: Number(query.maxArea) });
    if (query.q?.trim()) {
      builder.andWhere(
        '(property.reference ILIKE :search OR property.address ILIKE :search OR property.city ILIKE :search OR property.description ILIKE :search)',
        { search: `%${query.q.trim()}%` },
      );
    }
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
    if (query.minPrice || query.maxPrice) {
      const bounds = [
        query.minPrice ? 'price >= :minPrice' : '',
        query.maxPrice ? 'price <= :maxPrice' : '',
      ].filter(Boolean).join(' AND ');
      const parameters = {
        ...(query.minPrice ? { minPrice: Number(query.minPrice) } : {}),
        ...(query.maxPrice ? { maxPrice: Number(query.maxPrice) } : {}),
      };
      if (query.mode === 'alquiler') {
        builder.andWhere(`property.rentPrice IS NOT NULL AND ${bounds.replaceAll('price', 'property.rentPrice')}`, parameters);
      } else if (query.mode === 'venta') {
        builder.andWhere(`property.salePrice IS NOT NULL AND ${bounds.replaceAll('price', 'property.salePrice')}`, parameters);
      } else {
        builder.andWhere(
          `((property.salePrice IS NOT NULL AND ${bounds.replaceAll('price', 'property.salePrice')}) OR (property.rentPrice IS NOT NULL AND ${bounds.replaceAll('price', 'property.rentPrice')}))`,
          parameters,
        );
      }
    }
    const sortColumn = query.sort === 'area' ? 'property.area'
      : query.sort === 'price' ? query.mode === 'alquiler' ? 'property.rentPrice' : 'property.salePrice'
        : 'property.reference';
    const direction = query.order === 'desc' ? 'DESC' : 'ASC';
    const [items, total] = await builder.orderBy(sortColumn, direction)
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async saveProperty(input: Partial<PropertyEntity>, id?: string) {
    this.validateProperty(input);
    const entity = id
      ? await this.properties.findOne({ where: { id }, relations: { owner: true, office: true, keyOffice: true } })
      : this.properties.create();
    if (!entity) throw new NotFoundException('Inmueble no encontrado.');
    if (id && input.status && input.status !== 'alquilado' &&
      await this.contracts.exist({ where: { property: { id }, status: 'activo' } })) {
      throw new ConflictException('No se puede cambiar la disponibilidad de un inmueble con contrato activo.');
    }
    if (id) Object.assign(entity, input);
    else Object.assign(entity, input);
    entity.owner = await this.require(this.owners, this.relatedId(input.owner ?? entity.owner));
    entity.office = await this.require(this.offices, this.relatedId(input.office ?? entity.office));
    entity.keyOffice = input.keyOffice || entity.keyOffice
      ? await this.require(this.offices, this.relatedId(input.keyOffice ?? entity.keyOffice))
      : null;
    try { return await this.properties.save(entity); }
    catch (error) { throw new ConflictException('Referencia duplicada o relaciones inválidas.'); }
  }

  async deleteProperty(id: string) {
    const property = await this.require(this.properties, id);
    const contracts = await this.contracts.count({ where: { property: { id } } });
    const visits = await this.visits.count({ where: { property: { id } } });
    if (contracts || visits) throw new ConflictException('No se puede eliminar un inmueble con visitas o contratos asociados.');
    await this.properties.remove(property);
  }

  async saveSimple<T extends { id: string }>(repository: Repository<T>, input: Partial<T>, id?: string): Promise<T> {
    const entity = id ? await repository.findOne({ where: { id } as FindOptionsWhere<T> }) : repository.create();
    if (!entity) throw new NotFoundException('Registro no encontrado.');
    Object.assign(entity, input);
    try { return await repository.save(entity); }
    catch { throw new ConflictException('El registro infringe una restricción de unicidad o integridad.'); }
  }

  async removeSimple<T extends { id: string }>(repository: Repository<T>, id: string) {
    const entity = await repository.findOne({ where: { id } as FindOptionsWhere<T> });
    if (!entity) throw new NotFoundException('Registro no encontrado.');
    try { await repository.remove(entity); }
    catch { throw new ConflictException('No se puede eliminar el registro porque tiene relaciones asociadas.'); }
  }

  async saveVisit(input: Partial<VisitEntity>, id?: string) {
    if (!input.property || !input.client || !input.date || !input.time) throw new BadRequestException('Inmueble, cliente, fecha y hora son obligatorios.');
    const property = await this.require(this.properties, String(input.property));
    const client = await this.require(this.clients, String(input.client));
    const date = String(input.date);
    const time = String(input.time).slice(0, 5);
    if (!this.isRealDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      throw new BadRequestException('Fecha u hora inválidas.');
    }
    if (!['programada', 'realizada', 'cancelada'].includes(input.status ?? 'programada')) throw new BadRequestException('Estado de visita no válido.');
    if (input.status === 'programada' && new Date(`${date}T${time}:00`) <= new Date()) throw new BadRequestException('Una visita programada debe ser futura.');
    const conflict = await this.visits.createQueryBuilder('visit')
      .where('visit.property_id = :propertyId', { propertyId: property.id })
      .andWhere('visit.date = :date AND visit.time = :time', { date, time })
      .andWhere("visit.status <> 'cancelada'")
      .andWhere(id ? 'visit.id <> :id' : '1 = 1', { id })
      .getOne();
    if (conflict) throw new ConflictException('Ya existe una visita en ese inmueble a esa fecha y hora.');
    const entity = id ? await this.require(this.visits, id) : this.visits.create();
    Object.assign(entity, input, { property, client, date, time });
    return this.visits.save(entity);
  }

  async saveContract(input: Partial<RentalContractEntity>, id?: string) {
    const start = input.startDate ?? '';
    const end = input.endDate ?? '';
    const rent = Number(input.monthlyRent);
    const deposit = Number(input.deposit ?? 0);
    if (!input.code?.trim() || !input.conditions?.trim()) throw new BadRequestException('El código y las condiciones del contrato son obligatorios.');
    if (!this.isRealDate(start) || !this.isRealDate(end) || end <= start) throw new BadRequestException('El período del contrato no es válido.');
    if (!Number.isFinite(rent) || rent <= 0 || !Number.isFinite(deposit) || deposit < 0) throw new BadRequestException('El canon debe ser positivo y la garantía no puede ser negativa.');
    if (!Number.isInteger(Number(input.dueDay)) || Number(input.dueDay) < 1 || Number(input.dueDay) > 28) throw new BadRequestException('El día de vencimiento debe estar entre 1 y 28.');

    const status = input.status ?? 'pendiente';
    if (!['pendiente', 'activo', 'finalizado', 'cancelado'].includes(status)) throw new BadRequestException('Estado de contrato no válido.');
    return this.dataSource.transaction(async (manager) => {
      const property = await manager.findOne(PropertyEntity, { where: { id: this.relatedId(input.property) }, lock: { mode: 'pessimistic_write' } });
      if (!property) throw new NotFoundException('Inmueble no encontrado.');
      const owner = await this.require(manager.getRepository(OwnerEntity), this.relatedId(input.owner));
      const tenant = await this.require(manager.getRepository(TenantEntity), this.relatedId(input.tenant));
      const office = await this.require(manager.getRepository(OfficeEntity), this.relatedId(input.office));
      const repo = manager.getRepository(RentalContractEntity);
      const entity = id
        ? await repo.findOne({ where: { id }, relations: { property: true }, lock: { mode: 'pessimistic_write' } })
        : repo.create();
      if (!entity) throw new NotFoundException('Contrato no encontrado.');
      if (entity.status === 'activo' && entity.property.id !== property.id) {
        throw new ConflictException('No se puede cambiar el inmueble de un contrato activo.');
      }
      if (status === 'activo') {
        const overlap = await repo.createQueryBuilder('contract')
          .where('contract.property_id = :propertyId', { propertyId: property.id })
          .andWhere("contract.status = 'activo'")
          .andWhere('contract.startDate <= :end AND contract.endDate >= :start', { start, end })
          .andWhere(id ? 'contract.id <> :id' : '1 = 1', { id })
          .getOne();
        if (overlap) throw new ConflictException('El inmueble ya tiene un contrato activo superpuesto.');
        if (entity.status !== 'activo' && property.status !== 'disponible') throw new ConflictException('El inmueble no está disponible.');
      }
      Object.assign(entity, input, { property, owner, tenant, office, monthlyRent: rent, deposit, status });
      const saved = await repo.save(entity);
      if (status === 'activo') property.status = 'alquilado';
      else if (['finalizado', 'cancelado'].includes(status) && property.status === 'alquilado') property.status = 'disponible';
      await manager.save(property);
      if (status === 'finalizado') {
        const guarantee = await manager.getRepository(GuaranteeEntity).findOne({ where: { contract: { id: saved.id } } });
        if (guarantee) {
          guarantee.balanceToReturn = Number(guarantee.receivedAmount);
          guarantee.status = 'pendiente_devolucion';
          await manager.save(guarantee);
        }
      }
      return saved;
    });
  }

  async transitionContract(id: string, status: 'activo' | 'finalizado' | 'cancelado') {
    const contract = await this.contracts.findOne({
      where: { id }, relations: { property: true, owner: true, tenant: true, office: true },
    });
    if (!contract) throw new NotFoundException('Contrato no encontrado.');
    return this.saveContract({ ...contract, status }, id);
  }

  async savePayment(input: Partial<PaymentEntity>) {
    const contract = await this.require(this.contracts, this.relatedId(input.contract));
    const amount = Number(input.monthlyAmount ?? contract.monthlyRent);
    const paidAmount = Number(input.paidAmount ?? 0);
    const period = input.period ?? '';
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new BadRequestException('El período debe tener formato AAAA-MM.');
    if (!this.isRealDate(input.dueDate ?? '')) throw new BadRequestException('La fecha de vencimiento no es válida.');
    if (!input.dueDate?.startsWith(`${period}-`)) throw new BadRequestException('La fecha de vencimiento debe corresponder al período.');
    if (contract.status !== 'activo') throw new ConflictException('Solo se pueden registrar obligaciones para contratos activos.');
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > amount) throw new BadRequestException('El abono debe ser positivo y no puede superar el saldo pendiente.');
    if (paidAmount > 0 && !input.method?.trim()) throw new BadRequestException('Indica el método del abono inicial.');
    if (paidAmount > 0 && !this.isRealDate(input.paidAt ?? new Date().toISOString().slice(0, 10))) {
      throw new BadRequestException('La fecha del abono inicial no es válida.');
    }
    const exists = await this.payments.findOne({ where: { contract: { id: contract.id }, period } });
    if (exists) throw new ConflictException('Ya existe una obligación para ese contrato y período.');
    const balance = Number((amount - paidAmount).toFixed(2));
    const entity = this.payments.create({
      ...input, code: input.code?.trim() || `PAG-${randomUUID()}`, contract,
      monthlyAmount: amount, paidAmount, balance,
      status: balance === 0 ? 'pagado' : input.dueDate! < new Date().toISOString().slice(0, 10) ? 'vencido' : paidAmount > 0 ? 'parcial' : 'pendiente',
      paidAt: paidAmount > 0 ? input.paidAt ?? new Date().toISOString().slice(0, 10) : null,
    });
    return this.payments.save(entity);
  }

  async registerPayment(
    id: string,
    amount: number,
    method: string,
    details: { proof?: string; observations?: string } = {},
  ) {
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestException('El abono debe ser mayor que cero.');
    if (!method?.trim()) throw new BadRequestException('Indica el método de pago.');
    return this.dataSource.transaction(async (manager) => {
      const payment = await manager.findOne(PaymentEntity, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!payment) throw new NotFoundException('Pago no encontrado.');
      if (amount > Number(payment.balance)) throw new BadRequestException('El pago supera el saldo pendiente.');
      payment.paidAmount = Number(payment.paidAmount) + amount;
      payment.balance = Number((Number(payment.monthlyAmount) - Number(payment.paidAmount)).toFixed(2));
      payment.status = payment.balance === 0
        ? 'pagado'
        : payment.dueDate < new Date().toISOString().slice(0, 10) ? 'vencido' : 'parcial';
      payment.paidAt = new Date().toISOString().slice(0, 10);
      payment.method = method;
      if (details.proof !== undefined) payment.proof = details.proof || null;
      if (details.observations !== undefined) payment.observations = details.observations;
      return manager.save(payment);
    });
  }

  async registerGuaranteeMovement(id: string, input: { type: 'descuento' | 'devolucion'; amount: number; justification: string; date: string }) {
    if (!Number.isFinite(input.amount) || input.amount <= 0 || !input.justification.trim()) throw new BadRequestException('El monto y la justificación son obligatorios.');
    if (!['descuento', 'devolucion'].includes(input.type) || !this.isRealDate(input.date)) throw new BadRequestException('El tipo o la fecha del movimiento no son válidos.');
    return this.dataSource.transaction(async (manager) => {
      const guarantee = await manager.findOne(GuaranteeEntity, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!guarantee) throw new NotFoundException('Garantía no encontrada.');
      if (input.amount > Number(guarantee.balanceToReturn)) throw new BadRequestException('El movimiento supera el saldo de la garantía.');
      guarantee.balanceToReturn = Number((Number(guarantee.balanceToReturn) - input.amount).toFixed(2));
      guarantee.status = guarantee.balanceToReturn === 0 ? 'devuelta' : input.type === 'descuento' ? 'descuento_parcial' : 'devolucion_parcial';
      const movement = manager.create(GuaranteeMovementEntity, { ...input, guarantee });
      await manager.save(movement);
      await manager.save(guarantee);
      return guarantee;
    });
  }

  async dashboard() {
    const [properties, contracts, payments, guarantees, offices] = await Promise.all([
      this.properties.find({ relations: { office: true } }),
      this.contracts.find({ relations: { property: true, office: true } }),
      this.payments.find({ relations: { contract: { property: true } } }),
      this.guarantees.find({ relations: { contract: { property: true } } }),
      this.offices.find(),
    ]);
    const active = contracts.filter((item) => item.status === 'activo');
    const statusCounts = this.countBy(properties, (item) => item.status);
    const cityContracts = this.countBy(active, (item) => item.property.city);
    const rentalsByOffice = offices.map((office) => ({
      label: office.name,
      count: active.filter((item) => item.office.id === office.id).length,
    }));
    const monthlyIncome = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - index));
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      return { period, value: payments.filter((item) => item.period === period).reduce((sum, item) => sum + Number(item.paidAmount), 0) };
    });
    return {
      totalProperties: properties.length,
      availableProperties: properties.filter((item) => item.status === 'disponible').length,
      rentedProperties: properties.filter((item) => item.status === 'alquilado').length,
      occupancyRate: properties.length ? Math.round(properties.filter((item) => item.status === 'alquilado').length / properties.length * 100) : 0,
      activeContracts: active.length,
      expiringContracts: active.filter((item) => {
        const days = (new Date(item.endDate).getTime() - Date.now()) / 86_400_000;
        return days >= 0 && days <= 30;
      }).length,
      monthlyIncome,
      pendingPayments: payments.filter((item) => item.balance > 0 && item.status !== 'vencido').reduce((sum, item) => sum + Number(item.balance), 0),
      overduePayments: payments.filter((item) => item.balance > 0 && item.dueDate < new Date().toISOString().slice(0, 10)).reduce((sum, item) => sum + Number(item.balance), 0),
      guaranteesToReturn: guarantees.reduce((sum, item) => sum + Number(item.balanceToReturn), 0),
      propertiesByStatus: statusCounts,
      contractsByCity: cityContracts,
      collectedVsPending: { collected: payments.reduce((sum, item) => sum + Number(item.paidAmount), 0), pending: payments.reduce((sum, item) => sum + Number(item.balance), 0) },
      rentedByOffice: rentalsByOffice,
    };
  }

  async propertyOccupancy(from: string, to: string) {
    const contracts = await this.contracts.createQueryBuilder('contract')
      .innerJoinAndSelect('contract.property', 'property')
      .where("contract.status IN ('activo', 'finalizado')")
      .andWhere('contract.startDate <= :to AND contract.endDate >= :from', { from, to })
      .orderBy('property.reference', 'ASC')
      .getMany();
    const day = 86_400_000;
    const rangeStart = Date.parse(`${from}T00:00:00.000Z`);
    const rangeEnd = Date.parse(`${to}T00:00:00.000Z`) + day;
    const byProperty = new Map<string, {
      property: PropertyEntity;
      periods: Array<{ start: number; end: number }>;
    }>();

    for (const contract of contracts) {
      const property = contract.property;
      const current = byProperty.get(property.id) ?? { property, periods: [] };
      current.periods.push({
        start: Math.max(rangeStart, Date.parse(`${contract.startDate}T00:00:00.000Z`)),
        end: Math.min(rangeEnd, Date.parse(`${contract.endDate}T00:00:00.000Z`) + day),
      });
      byProperty.set(property.id, current);
    }

    const periodDays = Math.floor((rangeEnd - rangeStart) / day);
    return [...byProperty.values()].map(({ property, periods }) => {
      periods.sort((a, b) => a.start - b.start);
      let occupiedMilliseconds = 0;
      let start = 0;
      let end = 0;
      for (const period of periods) {
        if (end === 0) {
          ({ start, end } = period);
        } else if (period.start <= end) {
          end = Math.max(end, period.end);
        } else {
          occupiedMilliseconds += end - start;
          ({ start, end } = period);
        }
      }
      if (end !== 0) occupiedMilliseconds += end - start;
      const occupiedDays = Math.floor(occupiedMilliseconds / day);
      return {
        propertyId: property.id,
        reference: property.reference,
        type: property.type,
        city: property.city,
        status: property.status,
        occupiedDays,
        periodDays,
        occupancyRate: Number((occupiedDays / periodDays * 100).toFixed(2)),
      };
    }).sort((a, b) => b.occupiedDays - a.occupiedDays || a.reference.localeCompare(b.reference));
  }

  async seedAdmin(email: string, password: string) {
    if (!email || password.length < 12) throw new Error('INITIAL_ADMIN_EMAIL and a password of at least 12 characters are required.');
    if (await this.users.exist({ where: { email } })) return;
    await this.users.save(this.users.create({ email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: 'administrador', tenant: null, active: true }));
  }

  async seedUsers(accounts: Array<{ email: string; password: string; role: string; tenantNumber?: number }>) {
    const uniqueEmails = new Set(accounts.map((account) => account.email?.trim().toLowerCase()).filter(Boolean));
    if (uniqueEmails.size < 6) throw new Error('INITIAL_USERS_JSON debe incluir al menos seis correos distintos.');
    const tenants = await this.tenants.find({ order: { identification: 'ASC' } });
    for (const account of accounts) {
      if (!account.email?.includes('@') || !account.password || account.password.length < 12 ||
        !['administrador', 'agente', 'arrendatario'].includes(account.role)) {
        throw new Error('Cada cuenta inicial requiere correo, contraseña de 12 caracteres y rol válido.');
      }
      const tenant = account.role === 'arrendatario'
        ? tenants[Number(account.tenantNumber ?? 1) - 1]
        : null;
      if (account.role === 'arrendatario' && !tenant) throw new Error('La cuenta arrendataria debe referir un tenantNumber existente.');
      if (await this.users.exist({ where: { email: account.email.toLowerCase() } })) continue;
      await this.users.save(this.users.create({
        email: account.email.toLowerCase(),
        passwordHash: await bcrypt.hash(account.password, 12),
        role: account.role,
        tenant,
        active: true,
      }));
    }
  }

  async seedDemoData() {
    if (await this.offices.count() > 0) return;
    const offices = await this.offices.save(Array.from({ length: 5 }, (_, i) => this.offices.create({
      name: `InmoGestión ${['Machala', 'Pasaje', 'Santa Rosa', 'El Guabo', 'Huaquillas'][i]}`,
      city: ['Machala', 'Pasaje', 'Santa Rosa', 'El Guabo', 'Huaquillas'][i],
      canton: ['Machala', 'Pasaje', 'Santa Rosa', 'El Guabo', 'Huaquillas'][i],
      address: `Av. Central ${100 + i}`, phone: `07293010${i}`,
    })));
    const owners = await this.owners.save(Array.from({ length: 10 }, (_, i) => this.owners.create({
      identification: `070${String(i + 1).padStart(7, '0')}`, name: `Propietario de demostración ${i + 1}`,
      phone: `099${String(i + 1).padStart(7, '0')}`, email: `propietario${i + 1}@example.test`,
    })));
    const props = await this.properties.save(Array.from({ length: 25 }, (_, i) => this.properties.create({
      reference: `DEMO-${String(i + 1).padStart(3, '0')}`,
      type: ['casa', 'departamento', 'villa', 'local-comercial', 'oficina'][i % 5],
      area: 75 + i * 7, address: `Calle ${i + 1} y Av. Principal`,
      city: offices[i % offices.length].city, canton: offices[i % offices.length].canton, zone: ['Norte', 'Centro', 'Sur'][i % 3],
      description: `Inmueble de demostración ${i + 1}`, status: i < 12 ? 'disponible' : 'alquilado',
      mode: i % 3 === 0 ? 'ambas' : 'alquiler', salePrice: i % 3 === 0 ? 80000 + i * 1250 : null,
      rentPrice: 350 + i * 25, mainImage: '/property-placeholder.svg', gallery: ['/property-placeholder.svg'],
      features: { bedrooms: 2 + i % 4, bathrooms: 1 + i % 3, equipment: ['garaje'] },
      owner: owners[i % owners.length], office: offices[i % offices.length], keyOffice: offices[(i + 1) % offices.length],
    })));
    const clients = await this.clients.save(Array.from({ length: 20 }, (_, i) => this.clients.create({
      identification: `079${String(i + 1).padStart(7, '0')}`, name: `Cliente de demostración ${i + 1}`,
      phone: `098${String(i + 1).padStart(7, '0')}`, email: `cliente${i + 1}@example.test`,
    })));
    await this.visits.save(Array.from({ length: 20 }, (_, i) => this.visits.create({
      property: props[i % props.length], client: clients[i % clients.length],
      date: new Date(Date.now() + (i + 1) * 86_400_000).toISOString().slice(0, 10),
      time: `${String(9 + i % 8).padStart(2, '0')}:00`, status: 'programada', comment: 'Visita de demostración.',
    })));
    const tenants = await this.tenants.save(Array.from({ length: 15 }, (_, i) => this.tenants.create({
      identification: `080${String(i + 1).padStart(7, '0')}`, name: `Arrendatario de demostración ${i + 1}`,
      phone: `097${String(i + 1).padStart(7, '0')}`, email: `arrendatario${i + 1}@example.test`,
      address: `Dirección ${i + 1}, Ecuador`, occupation: 'Empleado', references: ['Referencia personal'], status: 'activo',
    })));
    const contracts = await this.contracts.save(Array.from({ length: 20 }, (_, i) => {
      const start = new Date(); start.setMonth(start.getMonth() - (i % 3));
      const end = new Date(start); end.setFullYear(end.getFullYear() + 1);
      return this.contracts.create({
        code: `CON-${String(i + 1).padStart(3, '0')}`, property: props[(i + 12) % props.length],
        owner: owners[i % owners.length], tenant: tenants[i % tenants.length], office: offices[i % offices.length],
        startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10),
        monthlyRent: 350 + i * 25, deposit: 700 + i * 50, dueDay: 5 + i % 20,
        conditions: 'Pago mensual según contrato.', observations: '', status: i < 15 ? 'activo' : 'pendiente',
      });
    }));
    for (const contract of contracts) {
      await this.guarantees.save(this.guarantees.create({
        contract, receivedAmount: contract.deposit, balanceToReturn: contract.status === 'finalizado' ? contract.deposit : 0,
        status: contract.status === 'finalizado' ? 'pendiente_devolucion' : 'retenida',
      }));
    }
    await this.payments.save(Array.from({ length: 60 }, (_, i) => {
      const contract = contracts[i % contracts.length];
      const date = new Date(); date.setMonth(date.getMonth() - Math.floor(i / 10));
      const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const paidAmount = i % 4 === 0 ? 0 : i % 7 === 0 ? Number(contract.monthlyRent) / 2 : Number(contract.monthlyRent);
      const balance = Number(contract.monthlyRent) - paidAmount;
      const dueDate = `${period}-${String(contract.dueDay).padStart(2, '0')}`;
      return this.payments.create({
        code: `PAG-${String(i + 1).padStart(3, '0')}`, contract, period, dueDate,
        paidAt: paidAmount ? dueDate : null, monthlyAmount: contract.monthlyRent, paidAmount, balance,
        method: paidAmount ? 'transferencia' : null, proof: null, observations: 'Pago de demostración.',
        status: balance === 0 ? 'pagado' : dueDate < new Date().toISOString().slice(0, 10) ? 'vencido' : paidAmount ? 'parcial' : 'pendiente',
      });
    }));
  }

  private validateProperty(input: Partial<PropertyEntity>) {
    const area = Number(input.area);
    const sale = input.salePrice == null ? null : Number(input.salePrice);
    const rent = input.rentPrice == null ? null : Number(input.rentPrice);
    if (!input.reference?.trim() || !input.type || !input.address?.trim() || !input.city?.trim() || !input.canton?.trim() || !input.mode) throw new BadRequestException('Completa los datos obligatorios del inmueble.');
    if (!['casa', 'departamento', 'villa', 'local-comercial', 'oficina'].includes(input.type)) throw new BadRequestException('Tipo de inmueble no válido.');
    if (!['venta', 'alquiler', 'ambas'].includes(input.mode)) throw new BadRequestException('Modalidad no válida.');
    if (!['disponible', 'reservado', 'alquilado', 'vendido', 'mantenimiento'].includes(input.status ?? 'disponible')) throw new BadRequestException('Estado de disponibilidad no válido.');
    if (!Number.isFinite(area) || area <= 0) throw new BadRequestException('La superficie debe ser positiva.');
    if ((sale !== null && (!Number.isFinite(sale) || sale <= 0)) || (rent !== null && (!Number.isFinite(rent) || rent <= 0))) throw new BadRequestException('Los precios deben ser positivos.');
    if ((input.mode === 'venta' && (sale === null || rent !== null)) || (input.mode === 'alquiler' && (rent === null || sale !== null)) || (input.mode === 'ambas' && (sale === null || rent === null))) throw new BadRequestException('Los precios deben coincidir con la modalidad.');
  }

  private async require<T extends { id: string }>(repository: Repository<T>, id: string): Promise<T> {
    const entity = await repository.findOne({ where: { id } as FindOptionsWhere<T> });
    if (!entity) throw new NotFoundException('No se encontró el registro relacionado.');
    return entity;
  }

  private relatedId(value: unknown): string {
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'object' && value !== null && 'id' in value && typeof value.id === 'string') {
      return value.id;
    }
    throw new BadRequestException('Falta una relación obligatoria.');
  }

  private isRealDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  private countBy<T>(items: T[], keyOf: (item: T) => string) {
    const counts = new Map<string, number>();
    for (const item of items) counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
    return [...counts].map(([label, count]) => ({ label, count }));
  }
}
