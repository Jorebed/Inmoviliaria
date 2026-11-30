import 'dotenv/config';
import { DataSource } from 'typeorm';
import { DOMAIN_ENTITIES } from './domain.entity';

const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) throw new Error('DATABASE_URL must be configured before running migrations.');

export default new DataSource({
  type: 'postgres',
  url: databaseUrl,
  schema: process.env['MIGRATION_SCHEMA'] ?? 'public',
  entities: DOMAIN_ENTITIES,
  migrations: [__dirname + '/migrations/*.js'],
  synchronize: false,
});
