// Push registration for the ACTIVE account (messaging belongs to the default Firebase app; the token is bound to the account on our server).
// Permission is requested once, after login, only when the person opens the app signed in (Android 13+ shows the system prompt).
import { useEffect } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { getMessaging, getToken, requestPermission, onTokenRefresh } from '@react-native-firebase/messaging';
import { getApp } from '@react-native-firebase/app';
import { useSession } from './session';

export function usePushRegistration() {
  const { h, me } = useSession();
  useEffect(() => {
    if (!h || !me) return; let off: (() => void) | undefined; let on = true;
    (async () => {
      try {
        if (Platform.OS === 'android' && Number(Platform.Version) >= 33) { const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS); if (r !== 'granted') return; }
        const m = getMessaging(getApp()); await requestPermission(m).catch(() => {});
        const token = await getToken(m); if (!on || !token) return;
        await h.call('subscribePush', { token, platform: 'android' });
        off = onTokenRefresh(m, t => { h.call('subscribePush', { token: t, platform: 'android' }).catch(() => {}); });
      } catch { /* push is optional: the app works fully without it */ }
    })();
    return () => { on = false; off?.(); };
  }, [h, me]);
}
