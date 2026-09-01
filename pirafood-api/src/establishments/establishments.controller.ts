import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthenticatedUser, Establishment } from '@pirafood/contracts';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OriginGuard } from '../auth/origin-guard';
import { CreateEstablishmentDto } from './dto/create-establishment.dto';
import { EstablishmentAccessGuard } from './establishment-access.guard';
import { EstablishmentDto, ErrorResponseDto } from './establishments.swagger';
import { EstablishmentsService } from './establishments.service';

@ApiTags('Establishments')
@Controller('establishments')
export class EstablishmentsController {
  constructor(private readonly establishmentsService: EstablishmentsService) {}

  @Post()
  @UseGuards(OriginGuard, JwtAuthGuard)
  @HttpCode(201)
  @ApiOperation({
    summary: 'Cria um estabelecimento e vincula automaticamente a pessoa autenticada',
  })
  @ApiResponse({ status: 201, type: EstablishmentDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  async create(
    @Req() request: Request,
    @Body() dto: CreateEstablishmentDto,
  ): Promise<Establishment> {
    const user = request.user as AuthenticatedUser;

    return this.establishmentsService.create(user.id, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Lista os estabelecimentos administrados pela pessoa autenticada' })
  @ApiResponse({ status: 200, type: [EstablishmentDto] })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  async list(@Req() request: Request): Promise<Establishment[]> {
    const user = request.user as AuthenticatedUser;

    return this.establishmentsService.listForUser(user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, EstablishmentAccessGuard)
  @ApiOperation({ summary: 'Retorna os dados administrativos basicos de um estabelecimento' })
  @ApiResponse({ status: 200, type: EstablishmentDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async detail(@Req() request: Request, @Param('id') id: string): Promise<Establishment> {
    const user = request.user as AuthenticatedUser;

    return this.establishmentsService.getByIdForUser(id, user.id);
  }
}
