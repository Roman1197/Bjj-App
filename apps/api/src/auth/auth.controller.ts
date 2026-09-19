import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  loginSchema,
  refreshSchema,
  registerSchema,
  socialLoginSchema,
  type AuthTokens,
} from '@bjj/shared';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import type { AuthenticatedUser, RequestWithUser } from './types';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  @Post('register')
  register(
    @Body(new ZodBody(registerSchema)) body: typeof registerSchema._output,
    @Req() req: RequestWithUser,
  ): Promise<AuthTokens> {
    return this.auth.register(body, clientContext(req));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  @Post('login')
  @HttpCode(200)
  login(
    @Body(new ZodBody(loginSchema)) body: typeof loginSchema._output,
    @Req() req: RequestWithUser,
  ): Promise<AuthTokens> {
    return this.auth.login(body, clientContext(req));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 900_000 } })
  @Post('social')
  @HttpCode(200)
  social(
    @Body(new ZodBody(socialLoginSchema)) body: typeof socialLoginSchema._output,
    @Req() req: RequestWithUser,
  ): Promise<AuthTokens> {
    return this.auth.socialLogin(body, clientContext(req));
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 3_600_000 } })
  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Body(new ZodBody(refreshSchema)) body: typeof refreshSchema._output,
    @Req() req: RequestWithUser,
  ): Promise<AuthTokens> {
    return this.auth.refresh(body.refreshToken, clientContext(req));
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.auth.logout(user.id);
  }
}

function clientContext(req: RequestWithUser): { userAgent?: string; ip?: string } {
  const ua = req.headers['user-agent'];
  return {
    userAgent: Array.isArray(ua) ? ua[0] : ua,
    ip: req.ip,
  };
}
