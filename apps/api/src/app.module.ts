import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule, ThrottlerStorage } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { BillingModule } from './billing/billing.module';
import { CatalogModule } from './catalog/catalog.module';
import { APP_CONFIG, ConfigModule } from './common/config/config.module';
import type { AppConfig } from './common/config/config.schema';
import { MailModule } from './common/mail/mail.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';
import { RedisThrottlerStorage } from './common/throttler/redis-throttler.storage';
import { ThrottlerStorageModule } from './common/throttler/throttler-storage.module';
import { EntitlementsModule } from './entitlements/entitlements.module';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { AcademiesModule } from './academies/academies.module';
import { AdminModule } from './admin/admin.module';
import { AssignmentsModule } from './assignments/assignments.module';
import { AttendanceModule } from './attendance/attendance.module';
import { ProgramsModule } from './programs/programs.module';
import { ProgressModule } from './progress/progress.module';
import { TrainingModule } from './training/training.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    RedisModule,
    MailModule,
    ThrottlerStorageModule,
    // ONE named throttler only: ThrottlerGuard applies every configured throttler to every
    // route, so a second "auth" bucket here would rate-limit the whole API at 5 req/15min.
    // Tighter per-endpoint limits are set with @Throttle({ default: ... }) on the handler.
    ThrottlerModule.forRootAsync({
      inject: [APP_CONFIG, RedisThrottlerStorage],
      useFactory: (_config: AppConfig, storage: ThrottlerStorage) => ({
        throttlers: [{ name: 'default', limit: 300, ttl: 900_000 }],
        storage,
      }),
    }),
    EntitlementsModule,
    AuthModule,
    UsersModule,
    AcademiesModule,
    CatalogModule,
    ProgramsModule,
    ProgressModule,
    TrainingModule,
    AssignmentsModule,
    AttendanceModule,
    MediaModule,
    BillingModule,
    AdminModule,
    HealthModule,
  ],
  providers: [
    // Order matters: rate limit, then authenticate. Per-endpoint role and entitlement guards
    // are applied locally with @UseGuards so a mistake there fails closed on one route only.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
