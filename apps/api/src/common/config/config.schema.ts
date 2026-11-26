import { z } from 'zod';

const idList = z
  .string()
  .default('')
  .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

/**
 * Environment contract. The process refuses to boot on a missing or malformed variable —
 * far better than discovering at 2am that PLAYBACK_SIGNING_KEY was empty in production.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  API_URL: z.url().default('http://localhost:3000'),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 chars'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().default(900), // 15 min
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().default(60),

  // Comma-separated audiences a provider ID token may be issued to. Empty disables that provider.
  APPLE_CLIENT_IDS: idList,
  GOOGLE_CLIENT_IDS: idList,
  // A Sign in with Apple key (.p8) from the Apple Developer portal. It signs the client secret
  // Apple's token and revoke endpoints demand, so without it the API cannot revoke an Apple
  // sign-in when the account is deleted — which App Review requires. PKCS8 PEM, \n-escaped.
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_PRIVATE_KEY_PEM: z.string().optional(),

  // Cloudflare Stream
  CF_ACCOUNT_ID: z.string().optional(),
  CF_STREAM_TOKEN: z.string().optional(),
  CF_STREAM_SIGNING_KEY_ID: z.string().optional(),
  CF_STREAM_SIGNING_KEY_PEM: z.string().optional(),
  CF_STREAM_WEBHOOK_SECRET: z.string().optional(),
  PLAYBACK_TICKET_TTL_SECONDS: z.coerce.number().int().default(7200), // 2h

  // Billing
  REVENUECAT_WEBHOOK_SECRET: z.string().optional(),
  REVENUECAT_PRO_ENTITLEMENT: z.string().default('pro'),
  REVENUECAT_ELITE_ENTITLEMENT: z.string().default('elite'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  // Email (password reset codes). Any SMTP provider: smtp://user:pass@smtp.example.com:587.
  // Unset: development logs the email instead; production sends nothing and says so.
  SMTP_URL: z.string().optional(),
  MAIL_FROM: z.string().default('BJJ Drills <no-reply@bjjdrills.app>'),

  SENTRY_DSN: z.string().optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
