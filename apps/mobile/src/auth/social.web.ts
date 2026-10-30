/**
 * Browser build: neither provider's native sheet exists here, so the sign-in screen shows email
 * and password only. Same exports as social.ts so the screen does not need to know.
 */
import type { SocialResult } from './social';

export type { SocialResult };

export const isAppleAvailable = (): Promise<boolean> => Promise.resolve(false);
export const isGoogleAvailable = (): boolean => false;

function unavailable(): Promise<SocialResult> {
  return Promise.reject(new Error('Not available in the browser'));
}
export const signInWithApple = unavailable;
export const signInWithGoogle = unavailable;
export const signOutOfProviders = (): Promise<void> => Promise.resolve();
