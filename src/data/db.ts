// Thin Firestore helpers over the ACTIVE account's handles. Field names are exactly the website's (see BCC-MOBILE-BACKEND-MAP.md).
import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, startAfter } from '@react-native-firebase/firestore';
import type { Handles } from '../core/firebase';

export type Row<T = any> = T & { id: string };
export { where, orderBy, limit, startAfter };
type QC = ReturnType<typeof where> | ReturnType<typeof orderBy> | ReturnType<typeof limit> | ReturnType<typeof startAfter>;

export async function rows<T = any>(h: Handles, path: string, ...c: QC[]): Promise<Row<T>[]> {
  const snap = await getDocs(query(collection(h.db, path), ...c));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
}
export async function one<T = any>(h: Handles, path: string): Promise<Row<T> | null> {
  const s = await getDoc(doc(h.db, path));
  return s.exists() ? ({ id: s.id, ...(s.data() as any) }) : null;
}
export type Snap = Awaited<ReturnType<typeof getDocs>>['docs'][number];
export async function page<T = any>(h: Handles, path: string, ...c: QC[]) {
  const snap = await getDocs(query(collection(h.db, path), ...c));
  return { rows: snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Row<T>[], last: snap.docs[snap.docs.length - 1] as Snap | undefined, size: snap.size };
}
