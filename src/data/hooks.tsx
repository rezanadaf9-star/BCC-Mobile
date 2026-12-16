// Tiny stale-while-revalidate cache. Keys are namespaced by uid, and the whole cache is dropped on account switch/logout
// so one account's private data can never be shown to another.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from '../core/session';
import type { Handles } from '../core/firebase';

const cache = new Map<string, unknown>();
export const clearCache = () => cache.clear();

export interface Q<T> { data: T | undefined; error: Error | null; loading: boolean; refreshing: boolean; refresh: () => Promise<void> }
/** @param key unique per query (without uid). @param fn receives the active handles. */
export function useQuery<T>(key: string, fn: (h: Handles) => Promise<T>, opts: { enabled?: boolean } = {}): Q<T> {
  const { h, me } = useSession();
  const enabled = opts.enabled !== false && !!h && !!me;
  const full = me ? `${me.id}:${key}` : key;
  const [data, setData] = useState<T | undefined>(() => cache.get(full) as T | undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(enabled && !cache.has(full));
  const [refreshing, setRefreshing] = useState(false);
  const run = useRef(fn);
  useEffect(() => { run.current = fn; });
  const seq = useRef(0);
  const load = useCallback(async (manual: boolean) => {
    if (!h || !enabled) return;
    const n = ++seq.current;
    if (manual) setRefreshing(true); else if (!cache.has(full)) setLoading(true);
    try { const v = await run.current(h); if (n !== seq.current) return; cache.set(full, v); setData(v); setError(null); }
    catch (e: any) { if (n === seq.current) setError(e instanceof Error ? e : new Error(String(e))); }
    finally { if (n === seq.current) { setLoading(false); setRefreshing(false); } }
  }, [h, enabled, full]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- state must reset when the account/query key changes
  useEffect(() => { setData(cache.get(full) as T | undefined); setError(null); if (enabled) { setLoading(!cache.has(full)); load(false); } else setLoading(false); }, [full, enabled, load]);
  const refresh = useCallback(() => load(true), [load]);
  return { data, error, loading, refreshing, refresh };
}
export const friendlyError = (e: Error | null) => !e ? '' : /network|unavailable|offline/i.test(e.message) ? 'No connection. Check your internet and pull down to retry.' : /permission|denied|unauthor/i.test(e.message) ? 'You do not have access to this.' : 'Something went wrong. Pull down to try again.';
