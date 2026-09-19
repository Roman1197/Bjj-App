import Constants from 'expo-constants';
import type { AuthTokens } from '@bjj/shared';
import { tokenStore, useSession } from '../auth/session';

const BASE_URL = (Constants.expoConfig?.extra?.apiUrl as string) ?? 'http://localhost:3000/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
    message: string,
  ) {
    super(message);
  }

  /** True when the API refused because the user needs a higher tier — open the paywall. */
  get needsUpgrade(): boolean {
    return (
      this.status === 403 &&
      typeof this.body === 'object' &&
      this.body !== null &&
      (this.body as { code?: string }).code === 'UPGRADE_REQUIRED'
    );
  }

  get requiredTier(): 'PRO' | 'ELITE' | null {
    const tier = (this.body as { requiredTier?: string } | null)?.requiredTier;
    return tier === 'PRO' || tier === 'ELITE' ? tier : null;
  }
}

/**
 * A single in-flight refresh. Without this, five parallel queries hitting a just-expired
 * access token would each rotate the refresh token, and four of them would be treated as
 * token replay by the server — logging the user out mid-session.
 */
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= (async () => {
    try {
      const { refreshToken } = await tokenStore.read();
      if (!refreshToken) return null;

      const response = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) {
        await tokenStore.clear();
        useSession.getState().setMe(null);
        return null;
      }

      const tokens = (await response.json()) as AuthTokens;
      await tokenStore.write(tokens);
      return tokens.accessToken;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; retryOn401?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, retryOn401 = true } = options;
  const { accessToken } = await tokenStore.read();

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 401 && retryOn401) {
    const fresh = await refreshAccessToken();
    if (fresh) return api<T>(path, { ...options, retryOn401: false });
  }

  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      (payload as { message?: string } | null)?.message ?? `Request failed (${response.status})`;
    throw new ApiError(response.status, payload, message);
  }
  return payload as T;
}
