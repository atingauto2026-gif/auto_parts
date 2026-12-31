/**
 * Tiny in-process TTL cache for catalogue reads.
 *
 * Every SSR page renders the header (categories) and most pages also read the
 * product list, so without a cache each page view made 2–4 Supabase round
 * trips of 0.5–3 s. A short TTL keeps the data fresh enough for a catalogue
 * that changes a few times a month while removing that cost from every render.
 *
 * - Concurrent calls for the same key share one in-flight request.
 * - If a refresh fails, the last good value is served (stale-on-error) so a
 *   Supabase hiccup degrades to slightly old content instead of a 5xx page.
 */
interface Entry {
  value: unknown
  expires: number
}

const store = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()

export function memo<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = store.get(key)
  if (hit && hit.expires > now) return Promise.resolve(hit.value as T)

  const pending = inflight.get(key)
  if (pending) return pending as Promise<T>

  const task = (async () => {
    try {
      const value = await loader()
      store.set(key, { value, expires: Date.now() + ttlMs })
      return value
    }
    catch (error) {
      if (hit) return hit.value as T
      throw error
    }
    finally {
      inflight.delete(key)
    }
  })()

  inflight.set(key, task)
  return task
}

/** Drop cached entries (all, or those whose key starts with the prefix). */
export function memoClear(prefix?: string): void {
  if (!prefix) {
    store.clear()
    return
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}

// Keep the cache warm across requests without leaking memory on a long-lived
// node process: expired entries are swept every 10 minutes.
const sweeper = setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of store) {
    if (entry.expires <= now) store.delete(key)
  }
}, 10 * 60 * 1000)
if (typeof sweeper === 'object' && 'unref' in sweeper) sweeper.unref()
