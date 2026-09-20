const mem: Record<string, string> = {};
export async function getItemAsync(k: string) { return (globalThis as any).__TOKENS?.[k] ?? mem[k] ?? null; }
export async function setItemAsync(k: string, v: string) { mem[k] = v; }
export async function deleteItemAsync(k: string) { delete mem[k]; }
