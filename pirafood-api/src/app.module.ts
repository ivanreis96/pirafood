import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { EstablishmentsModule } from './establishments/establishments.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [HealthModule, AuthModule, EstablishmentsModule, ProductsModule],
})
export class AppModule {}
