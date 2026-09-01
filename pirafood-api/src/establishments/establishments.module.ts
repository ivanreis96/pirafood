import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { EstablishmentAccessGuard } from './establishment-access.guard';
import { EstablishmentsController } from './establishments.controller';
import { EstablishmentsService } from './establishments.service';

@Module({
  controllers: [EstablishmentsController],
  providers: [PrismaService, EstablishmentAccessGuard, EstablishmentsService],
})
export class EstablishmentsModule {}
