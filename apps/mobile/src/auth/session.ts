import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import type { AuthTokens, MeResponse } from '@bjj/shared';

const ACCESS_KEY = 'bjj.accessToken';
const REFRESH_KEY = 'bjj.refreshToken';

/**
 * Tokens live in the Keychain / Android Keystore via expo-secure-store — never in
 * AsyncStorage, which is plain unencrypted files on disk.
 */
export const tokenStore = {
  async read(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_KEY),
      SecureStore.getItemAsync(REFRESH_KEY),
    ]);
    return { accessToken, refreshToken };
  },
  async write(tokens: AuthTokens): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_KEY, tokens.refreshToken),
    ]);
  },
  async clear(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
    ]);
  },
};

interface SessionState {
  status: 'loading' | 'signedIn' | 'signedOut';
  me: MeResponse | null;
  setMe: (me: MeResponse | null) => void;
  setStatus: (status: SessionState['status']) => void;
}

export const useSession = create<SessionState>((set) => ({
  status: 'loading',
  me: null,
  setMe: (me) => set({ me, status: me ? 'signedIn' : 'signedOut' }),
  setStatus: (status) => set({ status }),
}));

/** The app's view of what the user can open. Never the authority — the API is. */
export function useTier(): 'FREE' | 'PRO' | 'ELITE' {
  return useSession((s) => s.me?.entitlement.tier ?? 'FREE');
}

/**
 * Academies where this user is an owner or coach. Coach UI is gated on this being non-empty,
 * and every coach screen is scoped to one of these ids — the API re-checks the membership per
 * request, so hiding the tab is convenience, not access control.
 */
export function useCoachAcademies(): Array<{ id: string; name: string; slug: string }> {
  return useSession((s) =>
    (s.me?.academies ?? [])
      .filter((a) => a.role === 'OWNER' || a.role === 'COACH')
      .map(({ id, name, slug }) => ({ id, name, slug })),
  );
}
