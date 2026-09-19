// Loads apps/api/.env in local development. It never overrides variables already set, so a
// deployed environment's real secrets always win and a missing .env is simply a no-op.
import 'dotenv/config';
import 'reflect-metadata';
import helmet from '@fastify/helmet';
import { Logger, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { APP_CONFIG } from './common/config/config.module';
import type { AppConfig } from './common/config/config.schema';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      // Fastify sees the real client IP through the platform's proxy — required for per-IP
      // rate limits to mean anything.
      trustProxy: true,
      bodyLimit: 1_048_576, // 1 MB: no file bytes ever pass through this API
    }),
  );

  const config = app.get<AppConfig>(APP_CONFIG);
  const logger = new Logger('Bootstrap');

  await app.register(helmet, { contentSecurityPolicy: false });

  // URI versioning supplies the /v1 prefix itself — do NOT also call setGlobalPrefix('v1'),
  // or every route ends up served at /v1/v1/...
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.enableCors({
    origin: config.CORS_ORIGINS.length > 0 ? config.CORS_ORIGINS : false,
    credentials: true,
  });

  // No global ValidationPipe: every payload is parsed by its shared Zod schema at the
  // controller boundary, which is stricter and keeps one contract for app and API.

  app.enableShutdownHooks();

  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  logger.log(`API listening on ${config.API_URL} (${config.NODE_ENV})`);
}

void bootstrap();
