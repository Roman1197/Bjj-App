import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { api } from '../api/client';

/**
 * RevenueCat wraps StoreKit 2 and Play Billing. It validates receipts and sends our API a
 * webhook; the API is what actually grants the entitlement. The SDK's own entitlement view is
 * used only to make the UI feel instant.
 */
export async function configurePurchases(userId: string | null): Promise<void> {
  const extra = Constants.expoConfig?.extra ?? {};
  const apiKey = (Platform.OS === 'ios' ? extra.revenueCatIosKey : extra.revenueCatAndroidKey) as
    | string
    | undefined;
  if (!apiKey) return;

  await Purchases.configure({ apiKey, appUserID: userId ?? undefined });
}

/** Call right after login so purchases attach to our user id, not an anonymous one. */
export async function identify(userId: string): Promise<void> {
  await Purchases.logIn(userId);
}

export async function listPackages(): Promise<PurchasesPackage[]> {
  const offerings = await Purchases.getOfferings();
  return offerings.current?.availablePackages ?? [];
}

/**
 * Buy, then wait for OUR server to confirm. Unlocking purely on the SDK's response would
 * show content the API will refuse to sign a playback token for.
 */
export async function purchase(pkg: PurchasesPackage): Promise<{ unlocked: boolean }> {
  await Purchases.purchasePackage(pkg);
  return waitForEntitlement();
}

export async function restore(): Promise<{ unlocked: boolean }> {
  await Purchases.restorePurchases();
  return waitForEntitlement();
}

/** The webhook is usually sub-second, but poll briefly so the UI never lies. */
async function waitForEntitlement(attempts = 6): Promise<{ unlocked: boolean }> {
  for (let i = 0; i < attempts; i += 1) {
    const summary = await api<{ tier: string }>('/me/entitlements');
    if (summary.tier !== 'FREE') return { unlocked: true };
    await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
  }
  return { unlocked: false };
}
