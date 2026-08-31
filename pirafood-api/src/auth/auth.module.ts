import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaService } from '../prisma.service';
import { loadEnvironment } from '../config/environment';
import { PasswordService } from './password.service';
import { JwtCookieStrategy } from './jwt-cookie.strategy';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const environment = loadEnvironment();

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: environment.jwtSecret,
      signOptions: { expiresIn: environment.sessionTtlSeconds },
    }),
  ],
  controllers: [AuthController],
  providers: [PrismaService, PasswordService, JwtCookieStrategy, AuthService],
})
export class AuthModule {}
