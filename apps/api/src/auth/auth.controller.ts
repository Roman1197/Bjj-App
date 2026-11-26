import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  socialLoginSchema,
  type AuthTokens,
} from '@bjj/shared';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import type { AuthenticatedUser, RequestWithUser } from './types';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwords: PasswordResetService,
  ) {}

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

  /** Emails a reset code. 204 whether or not the address has an account. */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 900_000 } })
  @Post('password/forgot')
  @HttpCode(204)
  async forgotPassword(@Body(new ZodBody(forgotPasswordSchema)) body: typeof forgotPasswordSchema._output): Promise<void> {
    await this.passwords.forgot(body);
  }

  /** The emailed code and a new password: sets it, ends other sessions, and signs in. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 900_000 } })
  @Post('password/reset')
  @HttpCode(200)
  resetPassword(
    @Body(new ZodBody(resetPasswordSchema)) body: typeof resetPasswordSchema._output,
    @Req() req: RequestWithUser,
  ): Promise<AuthTokens> {
    return this.passwords.reset(body, clientContext(req));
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
