import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { DomainController } from './domain.controller';
import { DOMAIN_ENTITIES } from './domain.entity';
import { DomainService } from './domain.service';
import { RolesGuard } from './auth';
import { SeedService } from './seed.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        url: config.getOrThrow<string>('DATABASE_URL'),
        entities: DOMAIN_ENTITIES,
        migrations: [__dirname + '/migrations/*.js'],
        synchronize: config.get('NODE_ENV') !== 'production',
        retryAttempts: 5,
      }),
    }),
    TypeOrmModule.forFeature(DOMAIN_ENTITIES),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: Number(config.get<string>('JWT_EXPIRES_IN_SECONDS', '28800')) },
      }),
    }),
  ],
  controllers: [AuthController, DomainController],
  providers: [DomainService, RolesGuard, SeedService],
})
export class AppModule {}
