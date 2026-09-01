import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { EstablishmentsModule } from './establishments/establishments.module';

@Module({
  imports: [HealthModule, AuthModule, EstablishmentsModule],
})
export class AppModule {}
