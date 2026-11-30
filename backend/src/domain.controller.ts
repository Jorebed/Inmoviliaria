import {
  Body, ConflictException, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards,
  BadRequestException, UseInterceptors, UploadedFile, NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { MoreThan, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CurrentUser, JwtAuthGuard, Public, Roles, RolesGuard, UserRole } from './auth';
import {
  ClientEntity, OfficeEntity, OwnerEntity, PaymentEntity, PropertyEntity, RentalContractEntity,
  TenantEntity, UserEntity, VisitEntity, GuaranteeEntity,
} from './domain.entity';
import { DomainService } from './domain.service';

class PaymentDto {
  @IsString() contract!: string;
  @IsString() period!: string;
  @IsString() dueDate!: string;
  @IsNumber() @Min(0.01) monthlyAmount!: number;
  @IsNumber() @Min(0) paidAmount!: number;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() method?: string;
  @IsOptional() @IsString() paidAt?: string;
  @IsOptional() @IsString() proof?: string;
  @IsOptional() @IsString() observations?: string;
}

class PaymentReceiptDto {
  @IsNumber() @Min(0.01) amount!: number;
  @IsString() method!: string;
  @IsOptional() @IsString() proof?: string;
  @IsOptional() @IsString() observations?: string;
}

class GuaranteeMovementDto {
  @IsIn(['descuento', 'devolucion']) type!: 'descuento' | 'devolucion';
  @IsNumber() @Min(0.01) amount!: number;
  @IsString() @MinLength(3) justification!: string;
  @IsString() date!: string;
}

@ApiTags('Administración')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api')
export class DomainController {
  constructor(
    private readonly domain: DomainService,
    @InjectRepository(PropertyEntity) private readonly properties: Repository<PropertyEntity>,
    @InjectRepository(OfficeEntity) private readonly offices: Repository<OfficeEntity>,
    @InjectRepository(OwnerEntity) private readonly owners: Repository<OwnerEntity>,
    @InjectRepository(ClientEntity) private readonly clients: Repository<ClientEntity>,
    @InjectRepository(VisitEntity) private readonly visits: Repository<VisitEntity>,
    @InjectRepository(TenantEntity) private readonly tenants: Repository<TenantEntity>,
    @InjectRepository(RentalContractEntity) private readonly contracts: Repository<RentalContractEntity>,
    @InjectRepository(PaymentEntity) private readonly payments: Repository<PaymentEntity>,
    @InjectRepository(GuaranteeEntity) private readonly guarantees: Repository<GuaranteeEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
  ) {}

  @Get('users')
  @Roles('administrador')
  listUsers() {
    return this.users.find({ relations: { tenant: true }, order: { email: 'ASC' } })
      .then((users) => users.map(({ passwordHash: _passwordHash, ...user }) => user));
  }

  @Get('dashboard')
  @Roles('administrador', 'agente')
  @ApiOperation({ summary: 'Indicadores del panel administrativo' })
  getDashboard() { return this.domain.dashboard(); }

  @Get('catalog/properties')
  @Public()
  async listPublicProperties() {
    const firstPage = await this.domain.listProperties({ page: '1', limit: '100' });
    const properties = [...firstPage.items];
    for (let page = 2; page <= firstPage.pages; page += 1) {
      const nextPage = await this.domain.listProperties({ page: String(page), limit: '100' });
      properties.push(...nextPage.items);
    }
    return properties.map(({ id, reference, type, area, address, city, canton, zone, description,
      status, mode, salePrice, rentPrice, mainImage, gallery, features }) => ({
      id, reference, type, area, address, city, canton, zone, description, status, mode,
      salePrice, rentPrice, mainImage, gallery, features,
    }));
  }

  @Get('properties')
  @Roles('administrador', 'agente')
  listProperties(@Query() query: Record<string, string>) { return this.domain.listProperties(query); }

  @Post('properties')
  @Roles('administrador', 'agente')
  createProperty(@Body() body: Record<string, unknown>) { return this.domain.saveProperty(this.propertyInput(body)); }

  @Put('properties/:id')
  @Roles('administrador', 'agente')
  updateProperty(@Param('id') id: string, @Body() body: Record<string, unknown>) { return this.domain.saveProperty(this.propertyInput(body), id); }

  @Delete('properties/:id')
  @Roles('administrador')
  removeProperty(@Param('id') id: string) { return this.domain.deleteProperty(id); }

  @Get('owners')
  @Roles('administrador', 'agente')
  listOwners() { return this.owners.find({ order: { name: 'ASC' } }); }

  @Post('owners')
  @Roles('administrador')
  createOwner(@Body() body: Partial<OwnerEntity>) { return this.domain.saveSimple(this.owners, body); }

  @Put('owners/:id')
  @Roles('administrador')
  updateOwner(@Param('id') id: string, @Body() body: Partial<OwnerEntity>) { return this.domain.saveSimple(this.owners, body, id); }

  @Delete('owners/:id')
  @Roles('administrador')
  removeOwner(@Param('id') id: string) { return this.domain.removeSimple(this.owners, id); }

  @Get('offices')
  @Roles('administrador', 'agente')
  listOffices() { return this.offices.find({ order: { name: 'ASC' } }); }

  @Post('offices')
  @Roles('administrador')
  createOffice(@Body() body: Partial<OfficeEntity>) { return this.domain.saveSimple(this.offices, body); }

  @Put('offices/:id')
  @Roles('administrador')
  updateOffice(@Param('id') id: string, @Body() body: Partial<OfficeEntity>) { return this.domain.saveSimple(this.offices, body, id); }

  @Delete('offices/:id')
  @Roles('administrador')
  removeOffice(@Param('id') id: string) { return this.domain.removeSimple(this.offices, id); }

  @Get('clients')
  @Roles('administrador', 'agente')
  listClients() { return this.clients.find({ order: { name: 'ASC' } }); }

  @Post('clients')
  @Roles('administrador', 'agente')
  createClient(@Body() body: Partial<ClientEntity>) { return this.domain.saveSimple(this.clients, body); }

  @Get('visits')
  @Roles('administrador', 'agente')
  listVisits(@Query('propertyId') propertyId?: string, @Query('clientId') clientId?: string) {
    return this.visits.find({
      where: {
        ...(propertyId ? { property: { id: propertyId } } : {}),
        ...(clientId ? { client: { id: clientId } } : {}),
      },
      relations: { property: true, client: true },
      order: { date: 'ASC', time: 'ASC' },
    });
  }

  @Post('visits')
  @Roles('administrador', 'agente')
  saveVisit(@Body() body: Record<string, unknown>) {
    return this.domain.saveVisit({
      ...body,
      property: String(body['propertyId'] ?? body['property']),
      client: String(body['clientId'] ?? body['client']),
    } as unknown as Partial<VisitEntity>, typeof body['id'] === 'string' ? body['id'] : undefined);
  }

  @Get('tenants')
  @Roles('administrador', 'agente')
  listTenants(@CurrentUser() user: { role: UserRole; tenantId?: string }) {
    return user.role === 'arrendatario'
      ? this.tenants.find({ where: { id: user.tenantId } })
      : this.tenants.find({ relations: { contracts: true }, order: { name: 'ASC' } });
  }

  @Post('tenants')
  @Roles('administrador', 'agente')
  createTenant(@Body() body: Partial<TenantEntity>) { return this.domain.saveSimple(this.tenants, body); }

  @Put('tenants/:id')
  @Roles('administrador')
  updateTenant(@Param('id') id: string, @Body() body: Partial<TenantEntity>) { return this.domain.saveSimple(this.tenants, body, id); }

  @Delete('tenants/:id')
  @Roles('administrador')
  removeTenant(@Param('id') id: string) { return this.domain.removeSimple(this.tenants, id); }

  @Get('contracts')
  @Roles('administrador', 'agente', 'arrendatario')
  listContracts(
    @CurrentUser() user: { role: UserRole; tenantId?: string },
    @Query('status') status?: string,
    @Query('expiringInDays') expiringInDays?: string,
    @Query('city') city?: string,
    @Query('tenantId') tenantId?: string,
  ) {
    const query = this.contracts.createQueryBuilder('contract')
      .leftJoinAndSelect('contract.property', 'property')
      .leftJoinAndSelect('contract.owner', 'owner')
      .leftJoinAndSelect('contract.tenant', 'tenant')
      .leftJoinAndSelect('contract.office', 'office');
    if (status) query.andWhere('contract.status = :status', { status });
    if (user.role === 'arrendatario') query.andWhere('contract.tenant_id = :tenantId', { tenantId: user.tenantId });
    else if (tenantId) query.andWhere('contract.tenant_id = :tenantId', { tenantId });
    if (city) query.andWhere('property.city = :city', { city });
    if (expiringInDays) {
      const days = Number(expiringInDays);
      if (!Number.isInteger(days) || days < 0 || days > 3650) throw new BadRequestException('El plazo de vencimiento no es válido.');
      query.andWhere("contract.status = 'activo' AND contract.endDate BETWEEN CURRENT_DATE AND CURRENT_DATE + CAST(:days AS integer)", { days });
    }
    return query.orderBy('contract.endDate', 'ASC').getMany();
  }

  @Post('contracts')
  @Roles('administrador', 'agente')
  createContract(@Body() body: Partial<RentalContractEntity>) { return this.domain.saveContract(body); }

  @Put('contracts/:id')
  @Roles('administrador', 'agente')
  updateContract(@Param('id') id: string, @Body() body: Partial<RentalContractEntity>) { return this.domain.saveContract(body, id); }

  @Patch('contracts/:id/activate')
  @Roles('administrador', 'agente')
  activateContract(@Param('id') id: string) { return this.domain.transitionContract(id, 'activo'); }

  @Patch('contracts/:id/renew')
  @Roles('administrador', 'agente')
  renewContract(@Param('id') id: string, @Body() body: { endDate: string; monthlyRent?: number }) {
    return this.contracts.findOne({ where: { id }, relations: { property: true, owner: true, tenant: true, office: true } })
      .then((contract) => {
        if (!contract) throw new NotFoundException('Contrato no encontrado.');
        if (contract.status !== 'activo' || body.endDate <= contract.endDate) {
          throw new ConflictException('Solo se puede ampliar un contrato activo a una fecha posterior.');
        }
        return this.domain.saveContract({
          ...contract,
          endDate: body.endDate,
          monthlyRent: body.monthlyRent ?? contract.monthlyRent,
        }, id);
      });
  }

  @Patch('contracts/:id/finish')
  @Roles('administrador', 'agente')
  finishContract(@Param('id') id: string) { return this.domain.transitionContract(id, 'finalizado'); }

  @Patch('contracts/:id/cancel')
  @Roles('administrador', 'agente')
  cancelContract(@Param('id') id: string) { return this.domain.transitionContract(id, 'cancelado'); }

  @Get('payments')
  @Roles('administrador', 'agente', 'arrendatario')
  listPayments(@CurrentUser() user: { role: UserRole; tenantId?: string }, @Query('status') status?: string, @Query('tenantId') tenantId?: string) {
    const query = this.payments.createQueryBuilder('payment')
      .leftJoinAndSelect('payment.contract', 'contract')
      .leftJoinAndSelect('contract.tenant', 'tenant')
      .leftJoinAndSelect('contract.property', 'property');
    if (status) query.andWhere('payment.status = :status', { status });
    if (user.role === 'arrendatario') query.andWhere('contract.tenant_id = :tenantId', { tenantId: user.tenantId });
    else if (tenantId) query.andWhere('contract.tenant_id = :tenantId', { tenantId });
    return query.orderBy('payment.dueDate', 'ASC').getMany();
  }

  @Post('payments')
  @Roles('administrador', 'agente')
  addPayment(@Body() body: PaymentDto) {
    return this.domain.savePayment({
      ...body,
      contract: { id: body.contract } as RentalContractEntity,
    });
  }

  @Patch('payments/:id/abonos')
  @Roles('administrador', 'agente')
  registerPayment(@Param('id') id: string, @Body() body: PaymentReceiptDto) {
    return this.domain.registerPayment(id, body.amount, body.method, {
      proof: body.proof,
      observations: body.observations,
    });
  }

  @Get('guarantees')
  @Roles('administrador', 'agente')
  listGuarantees(@Query('pending') pending?: string) {
    return this.guarantees.find({
      where: pending === 'true' ? { balanceToReturn: MoreThanZero() } : {},
      relations: { contract: { property: true, tenant: true }, movements: true },
    });
  }

  @Post('guarantees/:id/movements')
  @Roles('administrador')
  moveGuarantee(@Param('id') id: string, @Body() body: GuaranteeMovementDto) {
    return this.domain.registerGuaranteeMovement(id, body);
  }

  @Get('reports/summary')
  @Roles('administrador', 'agente')
  reportSummary(@Query('city') city?: string, @Query('status') status?: string) {
    return this.properties.find({
      where: { ...(city ? { city } : {}), ...(status ? { status } : {}) },
      relations: { owner: true, office: true }, order: { city: 'ASC', reference: 'ASC' },
    });
  }

  @Get('reports/overdue')
  @Roles('administrador', 'agente')
  overdueReport() {
    return this.payments.find({
      where: { status: 'vencido' }, relations: { contract: { tenant: true, property: true } },
      order: { dueDate: 'ASC' },
    });
  }

  @Get('reports/income')
  @Roles('administrador', 'agente')
  async incomeReport(@Query('from') from: string, @Query('to') to: string) {
    if (!from || !to || !/^\d{4}-\d{2}$/.test(from) || !/^\d{4}-\d{2}$/.test(to) || from > to) {
      throw new BadRequestException('Indica un intervalo válido de períodos AAAA-MM.');
    }
    return this.payments.createQueryBuilder('payment')
      .leftJoinAndSelect('payment.contract', 'contract')
      .leftJoinAndSelect('contract.tenant', 'tenant')
      .where('payment.period BETWEEN :from AND :to', { from, to })
      .orderBy('payment.period', 'ASC')
      .getMany();
  }

  @Get('reports/tenants/:id/payments')
  @Roles('administrador', 'agente')
  tenantAccount(@Param('id') id: string) {
    return this.payments.find({
      where: { contract: { tenant: { id } } },
      relations: { contract: { tenant: true, property: true } },
      order: { dueDate: 'DESC' },
    });
  }

  @Get('reports/properties/:id/contracts')
  @Roles('administrador', 'agente')
  propertyHistory(@Param('id') id: string) {
    return this.contracts.find({
      where: { property: { id } },
      relations: { property: true, tenant: true, owner: true, office: true, payments: true },
      order: { startDate: 'DESC' },
    });
  }

  @Get('reports/offices/active-contracts')
  @Roles('administrador', 'agente')
  officesByActiveContracts() {
    return this.contracts.createQueryBuilder('contract')
      .innerJoin('contract.office', 'office')
      .select('office.id', 'officeId')
      .addSelect('office.name', 'officeName')
      .addSelect('COUNT(contract.id)', 'activeContracts')
      .where("contract.status = 'activo'")
      .groupBy('office.id')
      .addGroupBy('office.name')
      .orderBy('"activeContracts"', 'DESC')
      .getRawMany();
  }

  @Get('reports/occupancy')
  @Roles('administrador', 'agente')
  occupancyReport(@Query('from') from: string, @Query('to') to: string) {
    if (!isIsoDate(from) || !isIsoDate(to) || from > to ||
      Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`) > 3650 * 86_400_000) {
      throw new BadRequestException('Indica un intervalo válido de fechas (AAAA-MM-DD).');
    }
    return this.domain.propertyOccupancy(from, to);
  }

  @Post('properties/:id/images')
  @Roles('administrador', 'agente')
  @UseInterceptors(FileInterceptor('image', {
    storage: diskStorage({
      destination: (_req, _file, callback) => {
        const directory = join(process.cwd(), 'uploads');
        mkdirSync(directory, { recursive: true });
        callback(null, directory);
      },
      filename: (_req, file, callback) => callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return callback(new BadRequestException('Solo se aceptan imágenes JPEG, PNG o WebP.'), false);
      callback(null, true);
    },
  }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { image: { type: 'string', format: 'binary' } } } })
  async uploadImage(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @Query('main') main?: string) {
    if (!file) throw new BadRequestException('Selecciona una imagen válida.');
    const property = await this.properties.findOneBy({ id });
    if (!property) throw new NotFoundException('Inmueble no encontrado.');
    const url = `/uploads/${file.filename}`;
    property.gallery = [...(property.gallery ?? []), url];
    if (main === 'true' || property.mainImage === '/property-placeholder.svg') property.mainImage = url;
    await this.properties.save(property);
    return { url, mainImage: property.mainImage, gallery: property.gallery };
  }

  @Patch('properties/:id/images/main')
  @Roles('administrador', 'agente')
  async setMainImage(@Param('id') id: string, @Body() body: { url: string }) {
    const property = await this.properties.findOneBy({ id });
    if (!property) throw new NotFoundException('Inmueble no encontrado.');
    if (!property.gallery.includes(body.url)) throw new BadRequestException('La foto principal debe pertenecer a la galería del inmueble.');
    property.mainImage = body.url;
    await this.properties.save(property);
    return { mainImage: property.mainImage };
  }

  @Delete('properties/:id/images')
  @Roles('administrador', 'agente')
  async deleteImage(@Param('id') id: string, @Query('url') url: string) {
    const property = await this.properties.findOneBy({ id });
    if (!property) throw new NotFoundException('Inmueble no encontrado.');
    if (!url || !property.gallery.includes(url)) throw new NotFoundException('Imagen no encontrada en la galería.');
    property.gallery = property.gallery.filter((image) => image !== url);
    if (property.mainImage === url) property.mainImage = property.gallery[0] ?? '/property-placeholder.svg';
    await this.properties.save(property);
    return { mainImage: property.mainImage, gallery: property.gallery };
  }

  @Post('users')
  @Roles('administrador')
  async createUser(@Body() body: { email: string; password: string; role: UserRole; tenantId?: string }) {
    if (!body.email?.includes('@') || !body.password || body.password.length < 12 || !['administrador', 'agente', 'arrendatario'].includes(body.role)) throw new BadRequestException('Correo, contraseña segura y rol válido son obligatorios.');
    const tenant = body.tenantId ? await this.tenants.findOneBy({ id: body.tenantId }) : null;
    if (body.role === 'arrendatario' && !tenant) throw new BadRequestException('El usuario arrendatario debe vincularse con un arrendatario.');
    const saved = await this.domain.saveSimple(this.users, {
      email: body.email.toLowerCase(), passwordHash: await (await import('bcrypt')).hash(body.password, 12),
      role: body.role, tenant, active: true,
    });
    return { id: saved.id, email: saved.email, role: saved.role };
  }

  private propertyInput(body: Record<string, unknown>): Partial<PropertyEntity> {
    const { ownerId, officeId, keyOfficeId, ...fields } = body;
    return {
      ...fields,
      owner: ownerId ? ({ id: String(ownerId) } as OwnerEntity) : undefined,
      office: officeId ? ({ id: String(officeId) } as OfficeEntity) : undefined,
      keyOffice: keyOfficeId ? ({ id: String(keyOfficeId) } as OfficeEntity) : null,
    } as Partial<PropertyEntity>;
  }
}

function MoreThanZero() { return MoreThan(0); }

function isIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
