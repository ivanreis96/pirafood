import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { EstablishmentAccessGuard } from '../establishments/establishment-access.guard';
import { ProductsController, PublicProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  controllers: [ProductsController, PublicProductsController],
  providers: [PrismaService, EstablishmentAccessGuard, ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
