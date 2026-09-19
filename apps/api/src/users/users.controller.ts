import { Body, Controller, Delete, Get, HttpCode, Patch, Post } from '@nestjs/common';
import type { MeResponse } from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
import {
  registerDeviceSchema,
  updateProfileSchema,
  UsersService,
  type UpdateProfileInput,
} from './users.service';

@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    return this.users.me(user.id);
  }

  @Patch()
  @HttpCode(204)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(updateProfileSchema)) body: UpdateProfileInput,
  ): Promise<void> {
    return this.users.updateProfile(user.id, body);
  }

  @Post('devices')
  @HttpCode(204)
  registerDevice(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(registerDeviceSchema)) body: typeof registerDeviceSchema._output,
  ): Promise<void> {
    return this.users.registerDevice(user.id, body);
  }

  @Get('export')
  exportData(@CurrentUser() user: AuthenticatedUser): Promise<Record<string, unknown>> {
    return this.users.exportData(user.id);
  }

  @Delete()
  @HttpCode(204)
  deleteAccount(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.users.deleteAccount(user.id);
  }
}
