// Private files live in Firebase Storage (bucket path `${bucket}/${path}`) and are read with the signed-in account (rules decide access).
import * as FS from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { ref, writeToFile } from '@react-native-firebase/storage';
import type { Handles } from '../core/firebase';
import { MIME } from './materials';

export class FileError extends Error {}
const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80) || 'file';
/** Downloads to the app cache and returns the local file:// uri. Re-uses a cached copy. */
export async function download(h: Handles, path: string, bucket = 'bcc-content', name = 'file', onProgress?: (p: number) => void): Promise<string> {
  const dest = (FS.cacheDirectory || '') + 'bcc-' + safe(h.auth.currentUser?.uid ?? 'u').slice(0, 8) + '-' + safe(path.split('/').slice(-2).join('_')) + '-' + safe(name);
  const info = await FS.getInfoAsync(dest);
  if (info.exists && (info as any).size > 0) return dest;
  try {
    const task = writeToFile(ref(h.storage, bucket ? `${bucket}/${path}` : path), dest); // bucket '' = a full Storage path (e.g. alumni-photos/..)
    task.on('state_changed', s => onProgress?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0));
    await task;
    return dest;
  } catch (e: any) {
    await FS.deleteAsync(dest, { idempotent: true }).catch(() => {});
    const code = String(e?.code || '');
    throw new FileError(code.includes('object-not-found') ? 'This file is missing from storage. Please ask your teacher to upload it again.'
      : code.includes('unauthorized') || code.includes('unauthenticated') ? 'You do not have permission to open this file.' : 'The file could not be loaded. Check your internet connection and try again.');
  }
}
/** Opens a local file with the phone's own viewer (PDF reader, Word, gallery). Falls back to the share sheet. */
export async function openLocal(uri: string, ext: string) {
  const mime = MIME[ext] || '*/*';
  try {
    const content = await FS.getContentUriAsync(uri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', { data: content, flags: 1, type: mime });
  } catch {
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: mime });
    else throw new FileError('No app on this phone can open this file.');
  }
}
export async function shareLocal(uri: string, ext: string) { if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: MIME[ext] || undefined }); }
