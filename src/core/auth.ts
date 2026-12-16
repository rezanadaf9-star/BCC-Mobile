// Login / logout / switch. Mirrors js/core/auth.js: email+password -> registerSession -> custom token.
import { signInWithEmailAndPassword, signInWithCustomToken, signOut, onAuthStateChanged } from '@react-native-firebase/auth';
import { doc, getDoc, onSnapshot } from '@react-native-firebase/firestore';
import { getMessaging, getToken } from '@react-native-firebase/messaging';
import { getApp } from '@react-native-firebase/app';
import { handles, newSlotName, dropSlot, type Handles } from './firebase';
import { forget, listAccounts, remember, setCurrent } from './accounts';
import { loginEmail } from './features';
import type { Profile, RegisterSessionResult, SavedAccount } from '../types/models';

export class LoginError extends Error { constructor(public kind: 'validation' | 'credentials' | 'network' | 'no_profile' | 'wrong_portal' | 'inactive' | 'server', msg: string) { super(msg); } }

/** Safe messages only: never a Firebase code, server text or stack trace on screen. */
function toLoginError(e: any): LoginError {
  const code = String(e?.code ?? ''), reason = e?.details?.reason;
  if (reason === 'no_profile') return new LoginError('no_profile', 'No BCC account was found for this login.');
  if (reason === 'wrong_portal') return new LoginError('wrong_portal', 'This account is not registered for this login. Try the other tab.');
  if (reason === 'inactive') return new LoginError('inactive', 'This account is paused. Please contact the centre.');
  if (/network|unavailable/.test(code)) return new LoginError('network', 'No Sufficient Internet, Try Again....');
  if (/too-many/.test(code)) return new LoginError('credentials', 'Too many attempts. Please wait a few minutes and try again.');
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|user-disabled/.test(code)) return new LoginError('credentials', 'ID or password is not correct.');
  return new LoginError('server', 'No Sufficient Internet, Try Again....'); // new baseline: one friendly message also covers server/unknown failures
}
const shape = (id: string, d: any): Profile => ({
  id, role: d.role, full_name: d.full_name, login_id: d.login_id, is_active: d.is_active, photo_path: d.photo_path ?? null,
  ...(d.role === 'student' ? { student: { ...d.student, photo_path: d.photo_path ?? null } } : {}),
  ...(d.role === 'teacher' ? { teacher: d.teacher } : {}),
});

export async function login(portal: 'student' | 'teacher', identifier: string, password: string): Promise<{ h: Handles; me: Profile; replaced: number }> {
  let email: string;
  try { email = loginEmail(portal, identifier); } catch (e: any) { throw new LoginError('validation', e.message); }
  if (!password) throw new LoginError('validation', 'Enter your password.');
  const slot = newSlotName();
  const h = await handles(slot);
  const abort = async () => { try { await signOut(h.auth); } catch {} await dropSlot(slot); };
  try { await signInWithEmailAndPassword(h.auth, email, password); } catch (e) { await abort(); throw toLoginError(e); }
  let reg: RegisterSessionResult, me: Profile;
  try {
    reg = await h.call<RegisterSessionResult>('registerSession', { portal, platform: 'android', deviceLabel: 'BCC Android app' });
    me = shape(h.auth.currentUser!.uid, reg.profile);
    await signInWithCustomToken(h.auth, reg.customToken);
  } catch (e) { await abort(); throw toLoginError(e); }
  // same person signing in again replaces their older slot on this device
  const dup = (await listAccounts()).find(a => a.id === me.id);
  // Same person signing in again: end their previous session on the server too, otherwise it keeps using one of the 2 allowed sessions.
  if (dup && dup.slot !== slot) { await logoutAccount(dup).catch(() => {}); }
  await remember(toSaved(me, slot));
  return { h, me, replaced: reg.replaced_sessions ?? 0 };
}
export const toSaved = (me: Profile, slot: string): SavedAccount =>
  ({ id: me.id, role: me.role, name: me.full_name, loginId: me.login_id, classNo: me.student?.class_no ?? null, slot });

/** Restore a saved account's session (no password needed). Throws if that account was signed out. */
export async function restore(acc: SavedAccount): Promise<{ h: Handles; me: Profile }> {
  const h = await handles(acc.slot);
  const user = await new Promise<any>(res => { const un = onAuthStateChanged(h.auth, u => { un(); res(u); }); });
  if (!user) { await forget(acc.id); await dropSlot(acc.slot); throw new Error('That account was signed out. Please sign in again.'); }
  const s = await getDoc(doc(h.db, 'users', user.uid));
  if (!s.exists()) throw new Error('Account not found.');
  await setCurrent(acc.id);
  return { h, me: shape(s.id, s.data()) };
}

/** Signs out ONE account. Other saved accounts are not touched. */
export async function logoutAccount(acc: SavedAccount, h?: Handles) {
  const hh = h ?? await handles(acc.slot);
  try { const token = await getToken(getMessaging(getApp())); if (token) await hh.call('unsubscribePush', { token }); } catch { /* push is optional */ }
  try { await hh.call('logoutSession'); } catch {}
  try { await signOut(hh.auth); } catch {}
  await forget(acc.id); await dropSlot(acc.slot);
}

/** Signs out when the server revokes this device session (replaced by a newer login). Returns unsubscribe. */
export async function watchSession(h: Handles, onRevoked: () => void): Promise<() => void> {
  const u = h.auth.currentUser; if (!u) return () => {};
  const sid = (await u.getIdTokenResult()).claims.bsid as string | undefined; if (!sid) return () => {};
  return onSnapshot(doc(h.db, 'users', u.uid, 'sessions', sid),
    snap => { if (snap.metadata.fromCache && !snap.exists()) return; if (!snap.exists() || snap.data()?.revoked_at) onRevoked(); },
    () => {});
}
