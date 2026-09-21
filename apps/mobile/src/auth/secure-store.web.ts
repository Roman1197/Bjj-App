/**
 * Browser stand-in for expo-secure-store, which ships no web implementation: importing it in a
 * browser throws `getValueWithKeyAsync is not a function` during session hydration, before the
 * first screen renders.
 *
 * localStorage is NOT equivalent to the Keychain. Anything running on this origin can read it,
 * so it survives a reload but offers no protection against XSS. This exists so the app can be
 * reviewed in a browser — never for a deployment that holds real users' tokens.
 *
 * Falls back to memory because localStorage throws, rather than returning null, in Safari's
 * private mode and wherever site data is blocked.
 */
const fallback = new Map<string, string>();

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export async function getItem(key: string): Promise<string | null> {
  try {
    const value = store()?.getItem(key);
    if (value != null) return value;
  } catch {
    /* fall through to memory */
  }
  return fallback.get(key) ?? null;
}

export async function setItem(key: string, value: string): Promise<void> {
  fallback.set(key, value);
  try {
    store()?.setItem(key, value);
  } catch {
    /* memory already holds it */
  }
}

export async function deleteItem(key: string): Promise<void> {
  fallback.delete(key);
  try {
    store()?.removeItem(key);
  } catch {
    /* memory already cleared */
  }
}
