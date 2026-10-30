export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };
export const randomUUID = () => globalThis.crypto.randomUUID();
export async function digestStringAsync(_algorithm: string, data: string) {
  const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
