/**
 * Where the app talks to the API.
 *
 * The default of `http://localhost:3000/v1` is a trap on a physical phone: `localhost` is the
 * phone, so every request fails and the app simply looks broken. Expo already knows the
 * address the phone used to reach the dev machine — `hostUri`, e.g. "192.168.1.5:8081" — so
 * in development we reuse that host with the API's port and nobody has to paste an IP.
 */
export interface BaseUrlInput {
  /** EXPO_PUBLIC_API_URL, or expo.extra.apiUrl — set deliberately, so it always wins. */
  explicit?: string | null;
  /** Constants.expoConfig.hostUri: "<host>:<metro port>", absent outside a dev server. */
  hostUri?: string | null;
  apiPort?: number;
}

export function resolveBaseUrl({ explicit, hostUri, apiPort = 3000 }: BaseUrlInput): string {
  const chosen = explicit?.trim();
  if (chosen) return stripTrailingSlash(chosen);

  const host = hostFrom(hostUri);
  if (host !== null) return `http://${host}:${apiPort}/v1`;

  // No dev server to learn from: a simulator on the same machine, or a production build with
  // nothing configured — which is a misconfiguration the developer needs to see.
  return `http://localhost:${apiPort}/v1`;
}

/** hostUri carries a port, and can arrive with a scheme or a path; keep only the host. */
function hostFrom(hostUri?: string | null): string | null {
  const raw = hostUri?.trim();
  if (!raw) return null;

  const withoutScheme = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const host = withoutScheme.split('/')[0]?.split('?')[0]?.split(':')[0];
  return host && host.length > 0 ? host : null;
}

function stripTrailingSlash(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}
