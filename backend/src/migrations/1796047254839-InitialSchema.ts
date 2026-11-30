import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796047254839 implements MigrationInterface {
    name = 'InitialSchema1796047254839'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
        await queryRunner.query(`CREATE TABLE "public"."offices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "city" character varying NOT NULL, "canton" character varying NOT NULL, "address" character varying NOT NULL, "phone" character varying NOT NULL, CONSTRAINT "UQ_88aa5ebfe59f99cc747ca00f54f" UNIQUE ("name"), CONSTRAINT "PK_1ea41502c6dddcec44ad9fcbbb3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."owners" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "identification" character varying NOT NULL, "name" character varying NOT NULL, "phone" character varying NOT NULL, "email" character varying NOT NULL, CONSTRAINT "UQ_98f380835c392b24b195993f043" UNIQUE ("identification"), CONSTRAINT "PK_42838282f2e6b216301a70b02d6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."clients" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "identification" character varying NOT NULL, "name" character varying NOT NULL, "phone" character varying NOT NULL, "email" character varying NOT NULL, CONSTRAINT "UQ_3eb583043b658f83f8b1ed53890" UNIQUE ("identification"), CONSTRAINT "PK_f1ab7cf3a5714dbc6bb4e1c28a4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."properties" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" character varying NOT NULL, "type" character varying NOT NULL, "area" numeric(12,2) NOT NULL, "address" character varying NOT NULL, "city" character varying NOT NULL, "canton" character varying NOT NULL, "zone" character varying NOT NULL, "description" text NOT NULL, "status" character varying NOT NULL DEFAULT 'disponible', "mode" character varying NOT NULL, "salePrice" numeric(14,2), "rentPrice" numeric(12,2), "mainImage" text NOT NULL DEFAULT '/property-placeholder.svg', "gallery" jsonb NOT NULL DEFAULT '[]'::jsonb, "features" jsonb, "owner_id" uuid NOT NULL, "office_id" uuid NOT NULL, "key_office_id" uuid, CONSTRAINT "UQ_18b6a7567e9c83f99dcae17a896" UNIQUE ("reference"), CONSTRAINT "PK_2d83bfa0b9fcd45dee1785af44d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."visits" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "date" date NOT NULL, "time" TIME NOT NULL, "status" character varying NOT NULL DEFAULT 'programada', "comment" text NOT NULL DEFAULT '', "property_id" uuid, "client_id" uuid, CONSTRAINT "PK_0b0b322289a41015c6ea4e8bf30" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."tenants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "identification" character varying NOT NULL, "name" character varying NOT NULL, "phone" character varying NOT NULL, "email" character varying NOT NULL, "address" character varying NOT NULL, "occupation" character varying NOT NULL, "references" jsonb NOT NULL DEFAULT '[]'::jsonb, "status" character varying NOT NULL DEFAULT 'activo', CONSTRAINT "UQ_61e5b9b7ad930fba91877dc29d8" UNIQUE ("identification"), CONSTRAINT "PK_53be67a04681c66b87ee27c9321" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."rental_contracts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "startDate" date NOT NULL, "endDate" date NOT NULL, "monthlyRent" numeric(12,2) NOT NULL, "deposit" numeric(12,2) NOT NULL, "dueDay" smallint NOT NULL, "conditions" text NOT NULL, "observations" text NOT NULL DEFAULT '', "status" character varying NOT NULL DEFAULT 'pendiente', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "property_id" uuid, "owner_id" uuid, "tenant_id" uuid, "office_id" uuid, CONSTRAINT "UQ_44839136d68dcce57daf8c445a8" UNIQUE ("code"), CONSTRAINT "PK_7c28b11bd077460e3e9ff2590c0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."rental_payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "period" character varying NOT NULL, "dueDate" date NOT NULL, "paidAt" date, "monthlyAmount" numeric(12,2) NOT NULL, "paidAmount" numeric(12,2) NOT NULL DEFAULT '0', "balance" numeric(12,2) NOT NULL, "method" character varying, "proof" text, "observations" text NOT NULL DEFAULT '', "status" character varying NOT NULL DEFAULT 'pendiente', "contract_id" uuid, CONSTRAINT "UQ_538d549b786768f585eea86c59f" UNIQUE ("code"), CONSTRAINT "UQ_7968a0645a1204604a987908c5e" UNIQUE ("contract_id", "period"), CONSTRAINT "PK_200f1e68872f8e4272c35f76d52" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."guarantees" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "receivedAmount" numeric(12,2) NOT NULL, "balanceToReturn" numeric(12,2) NOT NULL DEFAULT '0', "status" character varying NOT NULL DEFAULT 'retenida', "contract_id" uuid, CONSTRAINT "PK_0952d3cdbdaa3d2a5d2089ceed3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."guarantee_movements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying NOT NULL, "amount" numeric(12,2) NOT NULL, "justification" text NOT NULL, "date" date NOT NULL, "guarantee_id" uuid, CONSTRAINT "PK_cd1d9f6e7e6689497dc592536ed" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "public"."users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "passwordHash" character varying NOT NULL, "role" character varying NOT NULL, "active" boolean NOT NULL DEFAULT true, "tenant_id" uuid, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "public"."properties" ADD CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67" FOREIGN KEY ("owner_id") REFERENCES "public"."owners"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."properties" ADD CONSTRAINT "FK_c9f42aedddbccdb01874deb31e1" FOREIGN KEY ("office_id") REFERENCES "public"."offices"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."properties" ADD CONSTRAINT "FK_d58ef28d840c662f9d52c032f63" FOREIGN KEY ("key_office_id") REFERENCES "public"."offices"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."visits" ADD CONSTRAINT "FK_a930cedb59540f5bed3a25e2cce" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."visits" ADD CONSTRAINT "FK_cc48c7133c4a7d8e59042bf873c" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" ADD CONSTRAINT "FK_9c96614dddc5a93186eff149890" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" ADD CONSTRAINT "FK_a09d69780627b1e25ba56d2ff05" FOREIGN KEY ("owner_id") REFERENCES "public"."owners"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" ADD CONSTRAINT "FK_ec41720906769e71c759289f676" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" ADD CONSTRAINT "FK_a3cd256f73c4952deb7b8fd4b47" FOREIGN KEY ("office_id") REFERENCES "public"."offices"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."rental_payments" ADD CONSTRAINT "FK_0a5c5f151dc25a181b59e2ebef9" FOREIGN KEY ("contract_id") REFERENCES "public"."rental_contracts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."guarantees" ADD CONSTRAINT "FK_7346820c7aa348b7e3eb626756a" FOREIGN KEY ("contract_id") REFERENCES "public"."rental_contracts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."guarantee_movements" ADD CONSTRAINT "FK_6b3a4fb8c03eb3ffc020a11ccf5" FOREIGN KEY ("guarantee_id") REFERENCES "public"."guarantees"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "public"."users" ADD CONSTRAINT "FK_109638590074998bb72a2f2cf08" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "public"."users" DROP CONSTRAINT "FK_109638590074998bb72a2f2cf08"`);
        await queryRunner.query(`ALTER TABLE "public"."guarantee_movements" DROP CONSTRAINT "FK_6b3a4fb8c03eb3ffc020a11ccf5"`);
        await queryRunner.query(`ALTER TABLE "public"."guarantees" DROP CONSTRAINT "FK_7346820c7aa348b7e3eb626756a"`);
        await queryRunner.query(`ALTER TABLE "public"."rental_payments" DROP CONSTRAINT "FK_0a5c5f151dc25a181b59e2ebef9"`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" DROP CONSTRAINT "FK_a3cd256f73c4952deb7b8fd4b47"`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" DROP CONSTRAINT "FK_ec41720906769e71c759289f676"`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" DROP CONSTRAINT "FK_a09d69780627b1e25ba56d2ff05"`);
        await queryRunner.query(`ALTER TABLE "public"."rental_contracts" DROP CONSTRAINT "FK_9c96614dddc5a93186eff149890"`);
        await queryRunner.query(`ALTER TABLE "public"."visits" DROP CONSTRAINT "FK_cc48c7133c4a7d8e59042bf873c"`);
        await queryRunner.query(`ALTER TABLE "public"."visits" DROP CONSTRAINT "FK_a930cedb59540f5bed3a25e2cce"`);
        await queryRunner.query(`ALTER TABLE "public"."properties" DROP CONSTRAINT "FK_d58ef28d840c662f9d52c032f63"`);
        await queryRunner.query(`ALTER TABLE "public"."properties" DROP CONSTRAINT "FK_c9f42aedddbccdb01874deb31e1"`);
        await queryRunner.query(`ALTER TABLE "public"."properties" DROP CONSTRAINT "FK_797b76e2d11a5bf755127d1aa67"`);
        await queryRunner.query(`DROP TABLE "public"."users"`);
        await queryRunner.query(`DROP TABLE "public"."guarantee_movements"`);
        await queryRunner.query(`DROP TABLE "public"."guarantees"`);
        await queryRunner.query(`DROP TABLE "public"."rental_payments"`);
        await queryRunner.query(`DROP TABLE "public"."rental_contracts"`);
        await queryRunner.query(`DROP TABLE "public"."tenants"`);
        await queryRunner.query(`DROP TABLE "public"."visits"`);
        await queryRunner.query(`DROP TABLE "public"."properties"`);
        await queryRunner.query(`DROP TABLE "public"."clients"`);
        await queryRunner.query(`DROP TABLE "public"."owners"`);
        await queryRunner.query(`DROP TABLE "public"."offices"`);
    }

}
