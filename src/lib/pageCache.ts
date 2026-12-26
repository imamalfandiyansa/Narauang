/**
 * Cache in-memory ringan (stale-while-revalidate) untuk data halaman antar tab.
 * Mencegah kedipan skeleton berulang saat pengguna berpindah tab di mobile/desktop,
 * sambil tetap menyegarkan data terbaru di latar belakang.
 */
const cacheStore = new Map<string, unknown>();

export function buildCacheKey(scope: string, pageKey: string): string {
  return `${scope}::${pageKey}`;
}

export function getPageCache<T>(scope: string, pageKey: string): T | null {
  const key = buildCacheKey(scope, pageKey);
  if (!cacheStore.has(key)) return null;
  return cacheStore.get(key) as T;
}

export function setPageCache<T>(scope: string, pageKey: string, value: T): void {
  cacheStore.set(buildCacheKey(scope, pageKey), value);
}

export function clearPageCache(scopePrefix?: string): void {
  if (!scopePrefix) {
    cacheStore.clear();
    return;
  }
  for (const key of cacheStore.keys()) {
    if (key.startsWith(`${scopePrefix}::`)) {
      cacheStore.delete(key);
    }
  }
}
