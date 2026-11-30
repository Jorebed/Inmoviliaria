import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { JwtService } from '@nestjs/jwt';
import { DomainService } from './domain.service';

class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(12) password!: string;
}

@ApiTags('Autenticación')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly domain: DomainService, private readonly jwt: JwtService) {}

  @Post('login')
  @ApiOperation({ summary: 'Iniciar sesión y obtener JWT' })
  async login(@Body() body: LoginDto) {
    try {
      const user = await this.domain.authenticate(body.email, body.password);
      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
        ...(user.tenant ? { tenantId: user.tenant.id } : {}),
      };
      return {
        accessToken: await this.jwt.signAsync(payload),
        user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenant?.id ?? null },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }
  }
}
