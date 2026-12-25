import type { AuthTokens } from '@bjj/shared';

/** The API is on this site's own origin (/v1): Vite proxies it in development, nginx in Docker. */
const BASE = '/v1';
const STORE = 'bjj-admin-session';

interface Session {
  accessToken: string;
  refreshToken: string;
}

/**
 * Kept in sessionStorage, so closing the tab signs the admin out. An admin session can change
 * anything; it should not outlive the browser tab it was opened in.
 */
function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null): void {
  try {
    if (session) sessionStorage.setItem(STORE, JSON.stringify(session));
    else sessionStorage.removeItem(STORE);
  } catch {
    /* private mode: the session lives only in memory, until the page reloads */
  }
  memory = session;
}

let memory: Session | null = readSession();
let refreshing: Promise<boolean> | null = null;
let onSignedOut: () => void = () => {};

export function setSignedOutHandler(handler: () => void): void {
  onSignedOut = handler;
}

export function hasSession(): boolean {
  return memory !== null;
}

/** An error the API explained: its message, and per-field problems when it validated a form. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Array<{ path: string; message: string }> = [],
  ) {
    super(message);
  }
}

async function refresh(): Promise<boolean> {
  const current = memory;
  if (!current) return false;
  const res = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken: current.refreshToken }),
  });
  if (!res.ok) return false;
  const tokens = (await res.json()) as AuthTokens;
  writeSession({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
  return true;
}

export async function api<T>(
  method: string,
  path: string,
  body?: unknown,
  retry = true,
): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(memory ? { authorization: `Bearer ${memory.accessToken}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retry && memory) {
    // One refresh at a time: several requests can fail together when the token expires.
    refreshing ??= refresh().finally(() => (refreshing = null));
    if (await refreshing) return api<T>(method, path, body, false);
    writeSession(null);
    onSignedOut();
    throw new ApiError(401, 'Your session ended. Sign in again.');
  }

  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => null)) as
    | (T & { message?: string | string[]; errors?: Array<{ path: string; message: string }> })
    | null;
  if (res.status === 429)
    throw new ApiError(429, 'Too many attempts. Wait a few minutes and try again.');
  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new ApiError(
      res.status,
      message ?? `The server answered ${res.status}`,
      data?.errors ?? [],
    );
  }
  return data as T;
}

export async function signIn(email: string, password: string): Promise<void> {
  const tokens = await api<AuthTokens>('POST', '/auth/login', { email, password }, false);
  writeSession({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
}

/** Emails a six-digit code. The answer is the same whether or not the address has an account. */
export async function forgotPassword(email: string): Promise<void> {
  await api<void>('POST', '/auth/password/forgot', { email, locale: 'en' }, false);
}

/** The code and a new password: sets it, ends every other session, and signs this one in. */
export async function resetPassword(email: string, code: string, password: string): Promise<void> {
  const tokens = await api<AuthTokens>(
    'POST',
    '/auth/password/reset',
    { email, code: code.trim(), password },
    false,
  );
  writeSession({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
}

export async function signOut(): Promise<void> {
  const current = memory;
  writeSession(null);
  if (current) {
    await fetch(`${BASE}/auth/logout`, {
      method: 'POST',
      headers: { authorization: `Bearer ${current.accessToken}` },
    }).catch(() => undefined);
  }
}

/** Query string from an object, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  );
  return entries.length
    ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString()}`
    : '';
}
