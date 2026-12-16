// Active-account session: handles, profile, class feature access. Switching rebuilds everything from the new account only.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { doc, getDoc } from '@react-native-firebase/firestore';
import type { Handles } from './firebase';
import { currentId, listAccounts } from './accounts';
import { login as doLogin, logoutAccount, restore, watchSession, toSaved } from './auth';
import { enabledFrom, type Access } from './features';
import { clearCache } from '../data/hooks';
import { clearPhotos } from '../data/photos';
import type { Profile, SavedAccount } from '../types/models';

type Status = 'booting' | 'signedOut' | 'ready';
interface Ctx {
  status: Status; me: Profile | null; h: Handles | null; access: Access; accessReady: boolean; refreshAccess: () => Promise<void>; accounts: SavedAccount[]; notice: string | null;
  signIn: (portal: 'student' | 'teacher', id: string, pw: string) => Promise<void>;
  switchTo: (id: string) => Promise<void>;
  signOutCurrent: () => Promise<void>;
  signOutAll: () => Promise<void>;
  removeAccount: (id: string) => Promise<void>;
  startAddAccount: () => void; addingAccount: boolean; cancelAdd: () => void;
}
const NONE: Access = { enabled: new Set(), attendanceGlobal: false, super15: false };
const C = createContext<Ctx>(null as any);
export const useSession = () => useContext(C);

async function loadAccess(h: Handles, me: Profile): Promise<Access> {
  if (me.role !== 'student') {
    // staff: attendance flag still applies to their menus; class switches do not
    const att = await getDoc(doc(h.db, 'app_settings', 'features')).then(s => s.exists() && s.data()?.attendance_enabled === true).catch(() => false);
    return { enabled: new Set(), attendanceGlobal: att, super15: false };
  }
  const classNo = me.student?.class_no;
  const [cls, att, s15] = await Promise.all([
    classNo == null ? null : getDoc(doc(h.db, 'classes', String(classNo))).catch(() => null),
    getDoc(doc(h.db, 'app_settings', 'features')).then(s => s.exists() && s.data()?.attendance_enabled === true).catch(() => false),
    getDoc(doc(h.db, 'super15_members', me.id)).then(s => s.exists() && s.data()?.is_active !== false).catch(() => false),
  ]);
  return { enabled: enabledFrom(cls?.exists() ? cls.data()?.features : undefined), attendanceGlobal: att, super15: s15 };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('booting');
  const [h, setH] = useState<Handles | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [access, setAccess] = useState<Access>(NONE);
  const [accessReady, setAccessReady] = useState(false);
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [addingAccount, setAdding] = useState(false);
  const unwatch = useRef<() => void>(() => {});
  const fallbackRef = useRef<(removedId?: string) => Promise<void>>(async () => {}); // breaks the activate <-> fallback cycle

  const activate = useCallback(async (nh: Handles, nme: Profile) => {
    unwatch.current(); // stop the previous account's watcher; clear account-specific state first
    setAccess(NONE); setAccessReady(false); clearCache(); clearPhotos();
    setH(nh); setMe(nme); setAdding(false);
    setAccounts(await listAccounts());
    setStatus('ready');
    loadAccess(nh, nme).then(a => { setAccess(a); setAccessReady(true); }).catch(() => setAccessReady(true));
    unwatch.current = await watchSession(nh, async () => {
      const acc = (await listAccounts()).find(a => a.id === nme.id);
      if (acc) await logoutAccount(acc, nh).catch(() => {});
      setNotice('You were signed out because this account was used on another device.');
      await fallbackRef.current(nme.id);
    });
  }, []);

  const fallback = useCallback(async (removedId?: string) => {
    const rest = (await listAccounts()).filter(a => a.id !== removedId);
    setAccounts(rest);
    for (const a of rest) { try { const r = await restore(a); await activate(r.h, r.me); return; } catch {} }
    unwatch.current(); clearCache(); clearPhotos(); setH(null); setMe(null); setAccess(NONE); setAccessReady(false); setStatus('signedOut');
  }, [activate]);
  useEffect(() => { fallbackRef.current = fallback; }, [fallback]);

  useEffect(() => { // cold start: restore last used account
    (async () => {
      const all = await listAccounts(); const cur = await currentId();
      const first = all.find(a => a.id === cur) ?? all[0];
      if (!first) { setStatus('signedOut'); return; }
      try { const r = await restore(first); await activate(r.h, r.me); } catch { await fallback(first.id); }
    })();
  }, [activate, fallback]);

  const value = useMemo<Ctx>(() => ({
    status, me, h, access, accessReady, accounts, notice, addingAccount,
    refreshAccess: async () => { if (h && me) setAccess(await loadAccess(h, me)); },
    signIn: async (portal, id, pw) => { const r = await doLogin(portal, id, pw); if (r.replaced > 0) setNotice('Your oldest device session was signed out (2 devices allowed).'); await activate(r.h, r.me); },
    switchTo: async id => { const a = (await listAccounts()).find(x => x.id === id); if (!a) return; const r = await restore(a); await activate(r.h, r.me); },
    signOutCurrent: async () => { if (!me || !h) return; unwatch.current(); unwatch.current = () => {}; await logoutAccount(toSaved(me, h.slot), h); await fallback(me.id); },
    signOutAll: async () => { unwatch.current(); unwatch.current = () => {}; for (const a of await listAccounts()) await logoutAccount(a).catch(() => {}); await fallback(); },
    removeAccount: async id => { const a = (await listAccounts()).find(x => x.id === id); if (!a) return; if (id === me?.id) { unwatch.current(); unwatch.current = () => {}; } await logoutAccount(a, id === me?.id ? h ?? undefined : undefined).catch(() => {}); if (id === me?.id) await fallback(id); else setAccounts(await listAccounts()); },
    startAddAccount: () => setAdding(true), cancelAdd: () => setAdding(false),
  }), [status, me, h, access, accessReady, accounts, notice, addingAccount, activate, fallback]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
