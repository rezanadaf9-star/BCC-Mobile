import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, Stack, usePathname, useRouter } from 'expo-router';
import { useSession } from '../../src/core/session';
import { BubbleNav, type NavItem } from '../../src/ui/BubbleNav';
import { MoreDrawer } from '../../src/ui/MoreDrawer';
import { OfflineBanner } from '../../src/ui/OfflineBanner';
import { useTheme } from '../../src/ui/theme-context';
import { usePushRegistration } from '../../src/core/push';
import type { Dest } from '../../src/features/registry';

const D = (id: string, label: string, icon: Dest['icon'], iconOn: Dest['iconOn'], route: string, group: Dest['group']): Dest => ({ id, label, icon, iconOn, route, gate: 'profile', group });
export default function StaffLayout() {
  const { me, status, access, accessReady } = useSession(); const { c } = useTheme(); const path = usePathname(); const router = useRouter(); const [more, setMore] = useState(false);
  usePushRegistration();
  if (status === 'signedOut') return <Redirect href="/login" />;
  if (!me) return null; if (me.role === 'student') return <Redirect href="/(student)" />;
  const admin = me.role === 'admin'; const att = access.attendanceGlobal; // attendance follows app_settings/features.attendance_enabled, like the website
  const home = D('home', 'Home', 'home-outline', 'home', '/(staff)', 'academic'), students = D('students', 'Students', 'people-outline', 'people', '/(staff)/students', 'academic');
  const attendance = D('attendance', 'Attendance', 'calendar-outline', 'calendar', '/(staff)/attendance', 'academic'), content = D('content', 'Content', 'albums-outline', 'albums', '/(staff)/content', 'learn');
  const classes = D('classes', 'Classes', 'school-outline', 'school', '/(staff)/classes', 'academic');
  const slots = admin ? [students, content, classes] : [students, ...(att ? [attendance] : []), content];
  const items: NavItem[] = [home, ...slots, D('more', 'More', 'grid-outline', 'grid', '', 'account')].map(d => ({ key: d.id, label: d.label, icon: d.icon, iconOn: d.iconOn }));
  const extra: Dest[] = [D('quizzes', 'Quizzes', 'help-circle-outline', 'help-circle', '/(staff)/quizzes', 'learn'), ...(admin ? [attendance].filter(() => att) : []).map(x => x), ...(admin ? [D('announcements', 'Announcements', 'megaphone-outline', 'megaphone', '/(staff)/announcements', 'centre'), D('teachers', 'Teachers', 'briefcase-outline', 'briefcase', '/(staff)/teachers', 'centre')] : []), D('profile', 'Profile', 'person-outline', 'person', '/(staff)/profile', 'account'), D('settings', 'Settings', 'settings-outline', 'settings', '/(staff)/settings', 'account')];
  const seg = path.replace(/^\//, '').split('/')[0]; const active = path === '/' ? 'home' : slots.some(s => s.id === seg) ? seg : 'more';
  const all = [home, ...slots, ...extra]; const go = (d: Dest) => { setMore(false); if (path === '/') router.push(d.route as any); else router.replace(d.route as any); };
  const onNav = (k: string) => { if (k === 'more') return setMore(true); if (k === 'home') return path === '/' ? undefined : (router.canDismiss() ? router.dismissTo('/') : router.replace('/')); const d = all.find(x => x.id === k); if (d) go(d); };
  const groups = (['learn', 'academic', 'centre', 'account'] as const).map(g => ({ group: g, items: extra.filter(e => e.group === g) })).filter(g => g.items.length);
  if (!accessReady) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', contentStyle: { backgroundColor: c.bg } }} />
      <BubbleNav items={items} active={active} onPress={onNav} />
      <MoreDrawer open={more} onClose={() => setMore(false)} groups={groups} me={me} onGo={go} />
      <OfflineBanner />
    </View>
  );
}
