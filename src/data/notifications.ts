import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSession } from '../core/session';
/** Unread notification count (server computes it: studentPortalCounts{kind:'unread'}). Students only; refreshed on foreground. */
export function useUnread() {
  const { h, me } = useSession(); const [n, setN] = useState(0);
  const load = useCallback(async () => { if (!h || me?.role !== 'student') return; try { const r = await h.call<{ unread: number }>('studentPortalCounts', { kind: 'unread' }); setN(r.unread || 0); } catch { /* badge is optional */ } }, [h, me]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch of a server value
  useEffect(() => { load(); const s = AppState.addEventListener('change', st => st === 'active' && load()); return () => s.remove(); }, [load]);
  return { unread: n, reload: load, clear: () => setN(0) };
}
