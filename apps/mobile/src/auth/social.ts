import * as AppleAuthentication from 'expo-apple-authentication';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import type { SocialLoginInput } from '@bjj/shared';
import { displayNameFrom } from './social-name';

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

/** What /auth/social takes, or null when the person backed out of the provider's sheet. */
export type SocialResult = SocialLoginInput | null;

// Client ids are public by design: they name the app to Google, they do not authorise it.
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** True on an iPhone or iPad that can show Apple's sheet, Expo Go included. */
export function isAppleAvailable(): Promise<boolean> {
  return Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync() : Promise.resolve(false);
}

export async function signInWithApple(): Promise<SocialResult> {
  // Apple gets the hash and echoes it into the token; the API gets the raw value and checks the
  // two match. A token captured from somewhere else carries someone else's hash.
  const nonce = `${Crypto.randomUUID()}${Crypto.randomUUID()}`;
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    });
    if (!credential.identityToken) throw new Error('Apple did not return an identity token');
    return {
      provider: 'apple',
      idToken: credential.identityToken,
      nonce,
      // Lets the API revoke this sign-in if the account is ever deleted (App Review requires it).
      authorizationCode: credential.authorizationCode ?? undefined,
      displayName: displayNameFrom(credential.fullName),
    };
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw e;
  }
}

let google: GoogleModule | null | undefined;

/**
 * Google sign-in is a native module, so it exists only in a development or store build — Expo
 * Go does not ship it, and importing it there throws. Loaded on first use, once.
 */
function loadGoogle(): GoogleModule | null {
  if (google !== undefined) return google;
  google = null;
  if (!GOOGLE_WEB_CLIENT_ID) return google;
  // Without the iOS id the build has no URL scheme for Google to return to (see app.config.js),
  // and the sheet would crash the app rather than fail.
  if (Platform.OS === 'ios' && !GOOGLE_IOS_CLIENT_ID) return google;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return google;
  try {
    const mod = require('@react-native-google-signin/google-signin') as GoogleModule;
    mod.GoogleSignin.configure({
      // The token's audience. The API's GOOGLE_CLIENT_IDS must list this id.
      webClientId: GOOGLE_WEB_CLIENT_ID,
      iosClientId: GOOGLE_IOS_CLIENT_ID,
    });
    google = mod;
  } catch {
    // Native module missing: a build made before the dependency was added.
  }
  return google;
}

export function isGoogleAvailable(): boolean {
  return loadGoogle() !== null;
}

export async function signInWithGoogle(): Promise<SocialResult> {
  const mod = loadGoogle();
  if (!mod) throw new Error('Google sign-in is not available in this build');
  const { GoogleSignin, isErrorWithCode, statusCodes } = mod;

  try {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const result = await GoogleSignin.signIn();
    if (result.type === 'cancelled') return null;
    if (!result.data.idToken) throw new Error('Google did not return an identity token');
    return {
      provider: 'google',
      idToken: result.data.idToken,
      displayName: displayNameFrom({ nickname: result.data.user.name }),
    };
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return null;
    if (isErrorWithCode(e) && e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('Google sign-in needs Google Play services on this device');
    }
    throw e;
  }
}

/**
 * Forget the Google account picked last time, so signing out and back in offers the chooser
 * again instead of silently reusing it. Apple keeps no app-side session to clear.
 */
export async function signOutOfProviders(): Promise<void> {
  const mod = loadGoogle();
  if (mod) await mod.GoogleSignin.signOut().catch(() => undefined);
}
