/**
 * Lightweight in-memory cache with TTL (Time-To-Live).
 *
 * Wraps any async function so repeated calls within the TTL window
 * return the cached result immediately instead of hitting Supabase/API again.
 *
 * Usage:
 *   const data = await fetchWithCache("key", () => supabase.from(...), 60_000);
 *
 * Cache is per browser tab (lives in module scope) and is automatically
 * invalidated after TTL ms. On navigation to the same page, stale data
 * shows instantly while the background refetch updates the view.
 */

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
};

const store = new Map<string, CacheEntry<unknown>>();

/**
 * Fetch with cache.
 * @param key       Unique cache key (e.g. "headmaster-reports-data")
 * @param fetcher   Async function that returns fresh data
 * @param ttlMs     How long to keep the cache (default: 60 seconds)
 */
export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = 60_000
): Promise<T> {
  const now = Date.now();
  const cached = store.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }

  const data = await fetcher();

  store.set(key, { data, expiresAt: now + ttlMs });

  return data;
}

/**
 * Manually invalidate a cache entry (e.g. after a mutation).
 */
export function invalidateCache(key: string) {
  store.delete(key);
}

/**
 * Invalidate cache entries matching a substring or regex pattern.
 */
export function invalidateCachePattern(pattern: string | RegExp) {
  const isRegex = pattern instanceof RegExp;
  for (const key of store.keys()) {
    if (isRegex ? pattern.test(key) : key.includes(pattern)) {
      store.delete(key);
    }
  }
}

/**
 * Clear all cached entries.
 */
export function clearAllCache() {
  store.clear();
}

const LOCAL_CACHE_PREFIX = "mindasih_master_";
const DEFAULT_LOCAL_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Cache non-sensitive master data (e.g. subjects, active instruments, general settings)
 * in localStorage with a daily TTL. Never store tokens, credentials, or sensitive PII.
 */
export async function fetchWithLocalCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_LOCAL_TTL_MS
): Promise<T> {
  if (typeof window === "undefined") {
    return fetcher();
  }

  const storageKey = `${LOCAL_CACHE_PREFIX}${key}`;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (parsed && typeof parsed.expiresAt === "number" && parsed.expiresAt > Date.now()) {
        return parsed.data;
      }
      window.localStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore localStorage parse/quota errors and fall back to network
  }

  const data = await fetcher();
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ data, expiresAt: Date.now() + ttlMs })
    );
  } catch {
    // Ignore localStorage quota errors
  }

  return data;
}

/**
 * Clear all non-sensitive master data caches from localStorage (e.g. on logout).
 */
export function clearMasterLocalCache() {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LOCAL_CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

