import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '@pirafood/contracts';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthenticatedUserDto, ErrorResponseDto } from './auth.swagger';
import { OriginGuard } from './origin-guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { setSessionCookie, clearSessionCookie } from './session-cookie.util';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(OriginGuard)
  @HttpCode(201)
  @ApiOperation({ summary: 'Cria uma nova conta de Usuario' })
  @ApiResponse({ status: 201, type: AuthenticatedUserDto })
  @ApiResponse({ status: 400, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  @ApiResponse({ status: 409, type: ErrorResponseDto })
  async register(@Body() dto: RegisterDto): Promise<AuthenticatedUser> {
    return this.authService.register(dto);
  }

  @Post('login')
  @UseGuards(OriginGuard)
  @HttpCode(200)
  @ApiOperation({ summary: 'Autentica um Usuario existente e emite o cookie de sessao' })
  @ApiResponse({ status: 200, type: AuthenticatedUserDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const { user, token } = await this.authService.login(dto);

    setSessionCookie(response, token);

    return user;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Retorna os dados basicos do Usuario autenticado' })
  @ApiResponse({ status: 200, type: AuthenticatedUserDto })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  async me(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthenticatedUser> {
    const user = request.user as AuthenticatedUser;
    const token = await this.authService.reissueToken(user.id);

    setSessionCookie(response, token);

    return user;
  }

  @Post('logout')
  @UseGuards(OriginGuard, JwtAuthGuard)
  @HttpCode(204)
  @ApiOperation({ summary: 'Encerra a sessao autenticada atual' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 401, type: ErrorResponseDto })
  @ApiResponse({ status: 403, type: ErrorResponseDto })
  logout(@Res({ passthrough: true }) response: Response): void {
    clearSessionCookie(response);
  }
}
