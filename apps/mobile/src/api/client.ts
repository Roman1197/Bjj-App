import Constants from 'expo-constants';
import type { AuthTokens } from '@bjj/shared';
import { tokenStore, useSession } from '../auth/session';
import { resolveBaseUrl } from './base-url';

const extra = Constants.expoConfig?.extra ?? {};

const BASE_URL = resolveBaseUrl({
  // EXPO_PUBLIC_* is inlined at build time, so this is how a real deployment points at its API.
  explicit: process.env.EXPO_PUBLIC_API_URL ?? (extra.apiUrl as string | undefined),
  hostUri: Constants.expoConfig?.hostUri,
  apiPort: Number(extra.apiPort ?? 3000),
});

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
    message: string,
  ) {
    super(message);
  }

  private get code(): string | null {
    if (this.status !== 403 || typeof this.body !== 'object' || this.body === null) return null;
    return (this.body as { code?: string }).code ?? null;
  }

  /** True when the API refused because the user needs a higher tier — open the paywall. */
  get needsUpgrade(): boolean {
    return this.code === 'UPGRADE_REQUIRED';
  }

  /**
   * True when the tier is already sufficient but the content is still inside an early-access
   * window. An upgrade to the early-access tier fixes it; otherwise only waiting does, so the
   * app shows a countdown rather than a generic paywall.
   */
  get isEarlyAccessOnly(): boolean {
    return this.code === 'EARLY_ACCESS_ONLY';
  }

  get requiredTier(): 'PRO' | 'ELITE' | null {
    const tier = (this.body as { requiredTier?: string } | null)?.requiredTier;
    return tier === 'PRO' || tier === 'ELITE' ? tier : null;
  }

  /** True when the request never reached the server at all. */
  get isUnreachable(): boolean {
    return this.status === 0;
  }

  /** ISO date the content opens, when the refusal was about timing. */
  get unlocksAt(): string | null {
    return (this.body as { unlocksAt?: string } | null)?.unlocksAt ?? null;
  }
}

/**
 * A single in-flight refresh. Without this, five parallel queries hitting a just-expired
 * access token would each rotate the refresh token, and four of them would be treated as
 * token replay by the server — logging the user out mid-session.
 */
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  // Capture the promise in a local: the shared slot is cleared in the `finally` below, so
  // returning the field itself would be a race waiting to happen.
  const inFlight = (refreshInFlight ??= (async () => {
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
  })());

  return inFlight;
}

/** The URL the app settled on, so a screen or a log can say where it is pointing. */
export const apiBaseUrl = BASE_URL;

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; retryOn401?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, retryOn401 = true } = options;
  const { accessToken } = await tokenStore.read();

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (cause) {
    // fetch fails with a bare "Network request failed" on a phone, which says nothing about
    // the two things that are actually wrong 99% of the time.
    throw new ApiError(
      0,
      { code: 'NETWORK_UNREACHABLE', cause: String(cause) },
      `Could not reach the API at ${BASE_URL}. Check it is running, and that this device is on the same network as the computer running it.`,
    );
  }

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
