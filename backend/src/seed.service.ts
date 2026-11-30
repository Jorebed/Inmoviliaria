import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DomainService } from './domain.service';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(private readonly domain: DomainService, private readonly config: ConfigService) {}

  async onApplicationBootstrap() {
    if (this.config.get('NODE_ENV') !== 'production') await this.domain.seedDemoData();
    const accounts = this.config.get<string>('INITIAL_USERS_JSON');
    if (accounts?.trim()) {
      const parsed: unknown = JSON.parse(accounts);
      if (!Array.isArray(parsed)) throw new Error('INITIAL_USERS_JSON debe ser una lista JSON de cuentas.');
      await this.domain.seedUsers(parsed);
      return;
    }
    const email = this.config.get<string>('INITIAL_ADMIN_EMAIL');
    const password = this.config.get<string>('INITIAL_ADMIN_PASSWORD');
    if (email && password) await this.domain.seedAdmin(email, password);
  }
}
