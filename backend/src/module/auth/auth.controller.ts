import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Response } from 'express';
import {
  type AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { Public } from '../../common/decorators/public.decorator.js';
import { ACCESS_COOKIE } from '../../common/guards/jwt-auth.guard.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SocketTokenDto } from './dto/socket-token.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { SESSION_SECONDS, TokenService } from './token.service.js';

const LOGIN_LIMIT = { default: { ttl: 60_000, limit: 10 } };

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Throttle(LOGIN_LIMIT)
  @Post('register')
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserResponseDto> {
    const user = await this.auth.register(body);
    await this.startSession(response, user.id);
    return UserResponseDto.from(user);
  }

  @Public()
  @Throttle(LOGIN_LIMIT)
  @HttpCode(200)
  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserResponseDto> {
    const user = await this.auth.login(body);
    await this.startSession(response, user.id);
    return UserResponseDto.from(user);
  }

  @Public()
  @HttpCode(204)
  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(ACCESS_COOKIE, cookieOptions);
  }

  @Get('me')
  async me(@CurrentUser() user: AuthUser): Promise<UserResponseDto> {
    return UserResponseDto.from(await this.auth.currentUser(user.id));
  }

  @Get('socket-token')
  async socketToken(@CurrentUser() user: AuthUser): Promise<SocketTokenDto> {
    return { token: await this.tokens.signSocket(user.id) };
  }

  private async startSession(response: Response, userId: string) {
    response.cookie(ACCESS_COOKIE, await this.tokens.signSession(userId), {
      ...cookieOptions,
      maxAge: SESSION_SECONDS * 1000,
    });
  }
}
