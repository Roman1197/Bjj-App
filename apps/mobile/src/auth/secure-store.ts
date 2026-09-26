/**
 * Token storage, behind one indirection so the web build can swap the implementation.
 *
 * On a device this is the Keychain / Android Keystore — never AsyncStorage, which is plain
 * unencrypted files on disk. See secure-store.web.ts for what a browser gets instead, and why
 * it is weaker.
 */
import * as SecureStore from 'expo-secure-store';

export function getItem(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export function setItem(key: string, value: string): Promise<void> {
  return SecureStore.setItemAsync(key, value);
}

export function deleteItem(key: string): Promise<void> {
  return SecureStore.deleteItemAsync(key);
}
