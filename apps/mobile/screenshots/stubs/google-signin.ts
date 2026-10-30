// Bundled only because esbuild follows the require() in src/auth/social.ts. The app never calls
// it here: without EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID the Google button stays hidden.
export const GoogleSignin = {
  configure() {},
  async hasPlayServices() { return false; },
  async signIn(): Promise<never> { throw new Error('Not available in the browser'); },
  async signOut() { return null; },
};
export const statusCodes = { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED', PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE' };
export const isErrorWithCode = (e: unknown): e is { code: string } => typeof (e as { code?: unknown })?.code === 'string';
