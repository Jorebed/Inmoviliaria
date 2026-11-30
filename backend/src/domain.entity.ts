import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';

@Entity('offices')
export class OfficeEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) name!: string;
  @Column() city!: string;
  @Column() canton!: string;
  @Column() address!: string;
  @Column() phone!: string;
  @OneToMany(() => PropertyEntity, (property) => property.office) properties!: PropertyEntity[];
}

@Entity('owners')
@Unique(['identification'])
export class OwnerEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() identification!: string;
  @Column() name!: string;
  @Column() phone!: string;
  @Column() email!: string;
  @OneToMany(() => PropertyEntity, (property) => property.owner) properties!: PropertyEntity[];
}

@Entity('clients')
@Unique(['identification'])
export class ClientEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() identification!: string;
  @Column() name!: string;
  @Column() phone!: string;
  @Column() email!: string;
  @OneToMany(() => VisitEntity, (visit) => visit.client) visits!: VisitEntity[];
}

@Entity('properties')
@Unique(['reference'])
export class PropertyEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() reference!: string;
  @Column() type!: string;
  @Column('decimal', { precision: 12, scale: 2 }) area!: number;
  @Column() address!: string;
  @Column() city!: string;
  @Column() canton!: string;
  @Column() zone!: string;
  @Column('text') description!: string;
  @Column({ default: 'disponible' }) status!: string;
  @Column() mode!: string;
  @Column('decimal', { precision: 14, scale: 2, nullable: true }) salePrice!: number | null;
  @Column('decimal', { precision: 12, scale: 2, nullable: true }) rentPrice!: number | null;
  @Column({ type: 'text', default: '/property-placeholder.svg' }) mainImage!: string;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) gallery!: string[];
  @Column({ type: 'jsonb', nullable: true }) features!: Record<string, unknown> | null;
  @ManyToOne(() => OwnerEntity, (owner) => owner.properties, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_id' }) owner!: OwnerEntity;
  @ManyToOne(() => OfficeEntity, (office) => office.properties, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'office_id' }) office!: OfficeEntity;
  @ManyToOne(() => OfficeEntity, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'key_office_id' }) keyOffice!: OfficeEntity | null;
  @OneToMany(() => VisitEntity, (visit) => visit.property) visits!: VisitEntity[];
  @OneToMany(() => RentalContractEntity, (contract) => contract.property) contracts!: RentalContractEntity[];
}

@Entity('visits')
export class VisitEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => PropertyEntity, (property) => property.visits, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'property_id' }) property!: PropertyEntity;
  @ManyToOne(() => ClientEntity, (client) => client.visits, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'client_id' }) client!: ClientEntity;
  @Column({ type: 'date' }) date!: string;
  @Column({ type: 'time' }) time!: string;
  @Column({ default: 'programada' }) status!: string;
  @Column({ type: 'text', default: '' }) comment!: string;
}

@Entity('tenants')
@Unique(['identification'])
export class TenantEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() identification!: string;
  @Column() name!: string;
  @Column() phone!: string;
  @Column() email!: string;
  @Column() address!: string;
  @Column() occupation!: string;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) references!: string[];
  @Column({ default: 'activo' }) status!: string;
  @OneToMany(() => RentalContractEntity, (contract) => contract.tenant) contracts!: RentalContractEntity[];
}

@Entity('rental_contracts')
@Unique(['code'])
export class RentalContractEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() code!: string;
  @ManyToOne(() => PropertyEntity, (property) => property.contracts, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'property_id' }) property!: PropertyEntity;
  @ManyToOne(() => OwnerEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'owner_id' }) owner!: OwnerEntity;
  @ManyToOne(() => TenantEntity, (tenant) => tenant.contracts, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'tenant_id' }) tenant!: TenantEntity;
  @ManyToOne(() => OfficeEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'office_id' }) office!: OfficeEntity;
  @Column({ type: 'date' }) startDate!: string;
  @Column({ type: 'date' }) endDate!: string;
  @Column('decimal', { precision: 12, scale: 2 }) monthlyRent!: number;
  @Column('decimal', { precision: 12, scale: 2 }) deposit!: number;
  @Column({ type: 'smallint' }) dueDay!: number;
  @Column({ type: 'text' }) conditions!: string;
  @Column({ type: 'text', default: '' }) observations!: string;
  @Column({ default: 'pendiente' }) status!: string;
  @OneToMany(() => PaymentEntity, (payment) => payment.contract) payments!: PaymentEntity[];
  @OneToMany(() => GuaranteeEntity, (guarantee) => guarantee.contract) guarantees!: GuaranteeEntity[];
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}

@Entity('rental_payments')
@Unique(['contract', 'period'])
export class PaymentEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @ManyToOne(() => RentalContractEntity, (contract) => contract.payments, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'contract_id' }) contract!: RentalContractEntity;
  @Column() period!: string;
  @Column({ type: 'date' }) dueDate!: string;
  @Column({ type: 'date', nullable: true }) paidAt!: string | null;
  @Column('decimal', { precision: 12, scale: 2 }) monthlyAmount!: number;
  @Column('decimal', { precision: 12, scale: 2, default: 0 }) paidAmount!: number;
  @Column('decimal', { precision: 12, scale: 2 }) balance!: number;
  @Column({ type: 'varchar', nullable: true }) method!: string | null;
  @Column({ type: 'text', nullable: true }) proof!: string | null;
  @Column({ type: 'text', default: '' }) observations!: string;
  @Column({ default: 'pendiente' }) status!: string;
}

@Entity('guarantees')
export class GuaranteeEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => RentalContractEntity, (contract) => contract.guarantees, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'contract_id' }) contract!: RentalContractEntity;
  @Column('decimal', { precision: 12, scale: 2 }) receivedAmount!: number;
  @Column('decimal', { precision: 12, scale: 2, default: 0 }) balanceToReturn!: number;
  @Column({ default: 'retenida' }) status!: string;
  @OneToMany(() => GuaranteeMovementEntity, (movement) => movement.guarantee) movements!: GuaranteeMovementEntity[];
}

@Entity('guarantee_movements')
export class GuaranteeMovementEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @ManyToOne(() => GuaranteeEntity, (guarantee) => guarantee.movements, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'guarantee_id' }) guarantee!: GuaranteeEntity;
  @Column() type!: string;
  @Column('decimal', { precision: 12, scale: 2 }) amount!: number;
  @Column({ type: 'text' }) justification!: string;
  @Column({ type: 'date' }) date!: string;
}

@Entity('users')
@Unique(['email'])
export class UserEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() email!: string;
  @Column() passwordHash!: string;
  @Column() role!: string;
  @ManyToOne(() => TenantEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tenant_id' }) tenant!: TenantEntity | null;
  @Column({ default: true }) active!: boolean;
}

export const DOMAIN_ENTITIES = [
  OfficeEntity,
  OwnerEntity,
  ClientEntity,
  PropertyEntity,
  VisitEntity,
  TenantEntity,
  RentalContractEntity,
  PaymentEntity,
  GuaranteeEntity,
  GuaranteeMovementEntity,
  UserEntity,
];
