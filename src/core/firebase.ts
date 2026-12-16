// The only file that creates Firebase apps. Each saved BCC account lives in its own NAMED native Firebase app ("slot"),
// the same idea as js/core/firebase-client.js on the website. Options are the PUBLIC values of google-services.json.
import { initializeApp, getApps, deleteApp, type ReactNativeFirebase } from '@react-native-firebase/app';
import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { getStorage } from '@react-native-firebase/storage';
import gs from '../../google-services.json';

export const REGION = 'asia-south1';
export const AUTH_EMAIL_DOMAIN = 'students.bcc-portal.invalid'; // must match functions/.env on the server
export const ANDROID_PACKAGE = 'in.bccbirpur.brilliantcoachingcentre';
const client = gs.client.find(c => c.client_info.android_client_info.package_name === ANDROID_PACKAGE);
if (!client) throw new Error('google-services.json has no Android client for ' + ANDROID_PACKAGE); // fail loudly, never fall back silently
// Public client config, taken from the same file the native build uses (single source of truth).
const OPTIONS = {
  apiKey: client.api_key[0].current_key,
  appId: client.client_info.mobilesdk_app_id,
  projectId: gs.project_info.project_id,
  storageBucket: gs.project_info.storage_bucket,
  messagingSenderId: gs.project_info.project_number,
  // React Native Firebase's JS layer rejects a secondary app unless databaseURL is a string. BCC has no Realtime Database
  // (google-services.json has no firebase_url), so an empty string satisfies validation and nothing ever reads it.
  databaseURL: (gs.project_info as { firebase_url?: string }).firebase_url ?? '',
};

export const newSlotName = () => 'acct-' + Date.now().toString(36);

export async function openSlot(name: string): Promise<ReactNativeFirebase.FirebaseApp> {
  const existing = getApps().find(a => a.name === name);
  return existing ?? (await initializeApp(OPTIONS, name));
}
export async function dropSlot(name: string) {
  const a = getApps().find(x => x.name === name);
  if (a) await deleteApp(a).catch(() => {});
}
export interface Handles {
  slot: string; app: ReactNativeFirebase.FirebaseApp;
  auth: ReturnType<typeof getAuth>; db: ReturnType<typeof getFirestore>; storage: ReturnType<typeof getStorage>;
  call: <T = any>(name: string, data?: unknown) => Promise<T>;
}
export async function handles(slot: string): Promise<Handles> {
  const app = await openSlot(slot);
  const fns = getFunctions(app, REGION);
  return {
    slot, app, auth: getAuth(app), db: getFirestore(app), storage: getStorage(app),
    // Same contract as FB.call() on the website: readable message, keeps code/details for the login screen.
    call: async (name, data = {}) => {
      try { return (await httpsCallable(fns, name)(data)).data as any; }
      catch (e: any) {
        const bare = !e?.message || e.message === 'internal';
        const err: any = new Error(bare ? `The server could not finish this request (${name}). Check your connection and try again.` : e.message);
        err.code = e?.code; err.details = e?.details; throw err;
      }
    },
  };
}
