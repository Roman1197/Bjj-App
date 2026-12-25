import { z } from 'zod';
import { AccessTier, AcademyRole, Belt, PlatformRole } from './enums.js';

/** Deliberately strict: this is the only place a password policy is defined. */
export const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(200)
  .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), {
    message: 'Include at least one letter and one number',
  });

export const registerSchema = z.object({
  email: z.email().max(254).toLowerCase().trim(),
  password: passwordSchema,
  displayName: z.string().min(2).max(60).trim(),
  belt: Belt.default('WHITE'),
  timezone: z.string().max(64).default('UTC'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email().max(254).toLowerCase().trim(),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(20).max(500) });

/** The languages a password-reset email can be written in. */
export const EmailLocale = z.enum(['en', 'pt', 'es', 'ru', 'he']);
export type EmailLocale = z.infer<typeof EmailLocale>;

/**
 * Step one of a forgotten password: email a reset code. The answer is the same whether or not
 * the address has an account, so it cannot be used to find out who is signed up.
 */
export const forgotPasswordSchema = z.object({
  email: z.email().max(254).toLowerCase().trim(),
  locale: EmailLocale.default('en'),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/** Step two: the six-digit code from the email and a new password. Signs the user in. */
export const resetPasswordSchema = z.object({
  email: z.email().max(254).toLowerCase().trim(),
  code: z.string().trim().regex(/^\d{6}$/, 'The code is the six digits from the email'),
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;

export const socialLoginSchema = z.object({
  provider: z.enum(['apple', 'google']),
  /** Provider ID token. Verified server-side against the provider's JWKS — never decoded client-side and trusted. */
  idToken: z.string().min(20),
  /**
   * Apple only, and required there: the raw nonce whose SHA-256 the app passed to Apple. The
   * token carries the hash, so a token lifted from another sign-in cannot be replayed here.
   */
  nonce: z.string().min(16).max(128).optional(),
  /**
   * Apple only: the one-time code from the same sign-in. The API redeems it for a refresh token
   * so it can revoke the sign-in if the account is deleted. Sign-in works without it.
   */
  authorizationCode: z.string().min(10).max(2000).optional(),
  displayName: z.string().min(2).max(60).trim().optional(),
});
export type SocialLoginInput = z.infer<typeof socialLoginSchema>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** seconds until the access token expires */
  expiresIn: number;
}

/** Access-token payload. Note: no entitlement claim — see docs/SECURITY.md. */
export interface AccessTokenClaims {
  sub: string;
  role: PlatformRole;
  jti: string;
  iat: number;
  exp: number;
}

export interface MeResponse {
  id: string;
  email: string;
  role: PlatformRole;
  profile: {
    displayName: string;
    avatarUrl: string | null;
    belt: Belt;
    stripes: number;
    prefersGi: boolean;
    timezone: string;
  };
  academies: Array<{ id: string; name: string; slug: string; role: AcademyRole }>;
  entitlement: {
    tier: AccessTier;
    expiresAt: string | null;
    /** program ids unlocked by one-off purchases, on top of the account tier */
    unlockedProgramIds: string[];
  };
}
