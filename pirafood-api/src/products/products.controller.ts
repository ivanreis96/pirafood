import { Body, Controller, Get, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Product, PublicProduct } from '@pirafood/contracts';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OriginGuard } from '../auth/origin-guard';
import { EstablishmentAccessGuard } from '../establishments/establishment-access.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ErrorResponseDto, ProductDto, PublicProductDto } from './products.swagger';
import { ProductsService } from './products.service';

@ApiTags('Public Catalog')
@Controller('public/establishments/:establishmentId/products')
export class PublicProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'Consulta publica dos produtos disponiveis (ativos) de um estabelecimento',
  })
  @ApiResponse({ status: 200, type: [PublicProductDto] })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async listPublic(@Param('establishmentId') establishmentId: string): Promise<PublicProduct[]> {
    return this.productsService.listPublicForEstablishment(establishmentId);
  }
}

@ApiTags('Products')
@Controller('establishments/:establishmentId/products')
@UseGuards(JwtAuthGuard, EstablishmentAccessGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @UseGuards(OriginGuard)
  @HttpCode(201)
  @ApiOperation({ summary: 'Cria um novo produto no catalogo do estabelecimento' })
  @ApiResponse({ status: 201, type: ProductDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async create(
    @Param('establishmentId') establishmentId: string,
    @Body() dto: CreateProductDto,
  ): Promise<Product> {
    return this.productsService.create(establishmentId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista todos os produtos do estabelecimento' })
  @ApiResponse({ status: 200, type: [ProductDto] })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async list(@Param('establishmentId') establishmentId: string): Promise<Product[]> {
    return this.productsService.listForEstablishment(establishmentId);
  }

  @Get(':productId')
  @ApiOperation({ summary: 'Retorna os detalhes de um produto do estabelecimento' })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async detail(
    @Param('establishmentId') establishmentId: string,
    @Param('productId') productId: string,
  ): Promise<Product> {
    return this.productsService.getByIdForEstablishment(productId, establishmentId);
  }

  @Patch(':productId')
  @UseGuards(OriginGuard)
  @ApiOperation({ summary: 'Atualiza os dados de um produto do estabelecimento' })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async update(
    @Param('establishmentId') establishmentId: string,
    @Param('productId') productId: string,
    @Body() dto: UpdateProductDto,
  ): Promise<Product> {
    return this.productsService.update(productId, establishmentId, dto);
  }

  @Patch(':productId/activate')
  @UseGuards(OriginGuard)
  @ApiOperation({ summary: 'Ativa um produto inativo (idempotente)' })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async activate(
    @Param('establishmentId') establishmentId: string,
    @Param('productId') productId: string,
  ): Promise<Product> {
    return this.productsService.activate(productId, establishmentId);
  }

  @Patch(':productId/deactivate')
  @UseGuards(OriginGuard)
  @ApiOperation({ summary: 'Desativa um produto ativo (idempotente)' })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 404, type: ErrorResponseDto })
  async deactivate(
    @Param('establishmentId') establishmentId: string,
    @Param('productId') productId: string,
  ): Promise<Product> {
    return this.productsService.deactivate(productId, establishmentId);
  }
}
