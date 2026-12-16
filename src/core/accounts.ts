// Saved-account registry. Stores ONLY id/role/name/loginId/classNo/slot. No passwords, no tokens (Firebase keeps the session per slot).
import * as SecureStore from 'expo-secure-store';
import type { SavedAccount } from '../types/models';
const KEY = 'bcc.accounts.v1', CUR = 'bcc.current.v1', MAX = 5;

export async function listAccounts(): Promise<SavedAccount[]> {
  try { const v = JSON.parse((await SecureStore.getItemAsync(KEY)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
const save = (a: SavedAccount[]) => SecureStore.setItemAsync(KEY, JSON.stringify(a.slice(0, MAX)));
export const currentId = () => SecureStore.getItemAsync(CUR);
export const setCurrent = (id: string | null) => id ? SecureStore.setItemAsync(CUR, id) : SecureStore.deleteItemAsync(CUR);

export async function remember(a: SavedAccount) {
  const all = await listAccounts(); const i = all.findIndex(x => x.id === a.id);
  if (i >= 0) all[i] = a; else all.push(a);
  await save(all); await setCurrent(a.id);
}
/** Removes one account only. Returns the removed entry so the caller can drop its Firebase app. Others are untouched. */
export async function forget(id: string): Promise<SavedAccount | undefined> {
  const all = await listAccounts(); const gone = all.find(x => x.id === id);
  await save(all.filter(x => x.id !== id));
  if ((await currentId()) === id) await setCurrent(null);
  return gone;
}
export const MAX_ACCOUNTS = MAX;
