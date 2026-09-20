// Minimal expo-router stand-in: the screens only use these five APIs.
import React from 'react';

export const __params: Record<string, string> = {};
export const __navLog: string[] = [];

export function useLocalSearchParams<T>() { return __params as T; }
export function useRouter() {
  const record = (verb: string) => (href: string) => { __navLog.push(`${verb} ${href}`); };
  return { push: record('push'), replace: record('replace'), back: () => __navLog.push('back') };
}
export const Link = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
export const Stack = Object.assign(({ children }: any) => <>{children}</>, { Screen: () => null });
export const Tabs = Object.assign(({ children }: any) => <>{children}</>, { Screen: () => null });
