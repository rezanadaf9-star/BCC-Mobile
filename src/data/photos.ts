// Profile photos come through the existing readStudentPhoto callable (base64) exactly like the website's photo().
import { useEffect, useState } from 'react';
import { useSession } from '../core/session';
import type { Handles } from '../core/firebase';
const mem = new Map<string, Promise<string | null>>();
export const clearPhotos = () => mem.clear();
export function loadPhoto(h: Handles, uid: string, path?: string | null): Promise<string | null> {
  if (!path) return Promise.resolve(null);
  const k = uid + ':' + path;
  if (!mem.has(k)) mem.set(k, h.call<any>('readStudentPhoto', { photoPath: path }).then(r => (r ? `data:${r.contentType};base64,${r.base64}` : null)).catch(() => { mem.delete(k); return null; }));
  return mem.get(k)!;
}
export function usePhoto(path?: string | null) {
  const { h, me } = useSession(); const [uri, setUri] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- clear the previous photo when the path changes
  useEffect(() => { let on = true; setUri(null); if (h && me && path) loadPhoto(h, me.id, path).then(u => on && setUri(u)); return () => { on = false; }; }, [h, me, path]);
  return uri;
}
