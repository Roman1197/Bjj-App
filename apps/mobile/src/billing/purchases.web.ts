/**
 * Browser stand-in for the RevenueCat SDK, which is native-only — it wraps StoreKit 2 and Play
 * Billing, and neither exists in a browser.
 *
 * This is not only about the paywall. Sign-in calls identify() on every successful login, so
 * without this module the native SDK throws and the browser build cannot get past the login
 * screen at all.
 *
 * The read paths return empty rather than throwing, so the paywall renders its layout with
 * nothing to buy. The write paths throw: silently resolving would tell the UI a purchase
 * succeeded when no money moved, and the API would then refuse to sign a playback token for
 * the content the user believes they just unlocked.
 */
import type { PurchasesPackage } from 'react-native-purchases';

const UNAVAILABLE = 'In-app purchases are unavailable in the browser — use the iOS or Android app.';

export async function configurePurchases(_userId: string | null): Promise<void> {
  // No SDK to configure. Native reads the RevenueCat key here and returns early without one.
}

export async function identify(_userId: string): Promise<void> {
  // Nothing to attach purchases to, and sign-in must not fail because of it.
}

export async function listPackages(): Promise<PurchasesPackage[]> {
  return [];
}

export async function purchase(_pkg: PurchasesPackage): Promise<{ unlocked: boolean }> {
  throw new Error(UNAVAILABLE);
}

export async function restore(): Promise<{ unlocked: boolean }> {
  throw new Error(UNAVAILABLE);
}
