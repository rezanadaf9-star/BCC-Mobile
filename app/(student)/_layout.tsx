import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Redirect, Stack, usePathname, useRouter } from 'expo-router';
import { useSession } from '../../src/core/session';
import { bottomNav } from '../../src/core/features';
import { allowed, destById, destForPath, visible, type Dest } from '../../src/features/registry';
import { BubbleNav, type NavItem } from '../../src/ui/BubbleNav';
import { MoreDrawer } from '../../src/ui/MoreDrawer';
import { LearnConnect } from '../../src/ui/LearnConnect';
import { useTheme } from '../../src/ui/theme-context';
import { SkeletonList } from '../../src/ui/kit';
import { OfflineBanner } from '../../src/ui/OfflineBanner';
import { useUnread } from '../../src/data/notifications';
import { usePushRegistration } from '../../src/core/push';

const FAB_PATHS = new Set(['/', '/lectures', '/notes', '/homework', '/quizzes', '/enotes', '/marks', '/attendance', '/timetable', '/announcements', '/fees', '/alumni', '/answer-sheets', '/meetings', '/ai-hub', '/quiz-leaderboard', '/class-students']);

export default function StudentLayout() {
  const { me, status, access, accessReady } = useSession(); const { c } = useTheme();
  const path = usePathname(); const router = useRouter(); const [more, setMore] = useState(false);
  useUnread(); usePushRegistration();
  const slots = useMemo(() => bottomNav(access).map(k => destById(k === 'quizzes' ? 'quizzes' : k === 'timetable' ? 'timetable' : k)), [access]);
  if (status === 'signedOut') return <Redirect href="/login" />;
  if (!me) return null;
  if (me.role !== 'student') return <Redirect href="/(staff)" />;
  const here = destForPath(path);
  if (accessReady && here && !allowed(access, here)) return <Redirect href="/(student)" />; // manual deep links to a disabled feature bounce home
  const items: NavItem[] = [
    { key: 'home', label: 'Home', icon: 'home-outline', iconOn: 'home' },
    ...slots.map(d => ({ key: d.id, label: d.label.replace('Class Schedule', 'Schedule'), icon: d.icon, iconOn: d.iconOn })),
    { key: 'more', label: 'More', icon: 'grid-outline', iconOn: 'grid' },
  ];
  const active = path === '/' ? 'home' : here && slots.some(s => s.id === here.id) ? here.id : 'more';
  const go = (d: Dest) => { setMore(false); if (path === '/') router.push(d.route as any); else router.replace(d.route as any); };
  const onNav = (k: string) => {
    if (k === 'more') return setMore(true);
    if (k === 'home') return path === '/' ? undefined : (router.canDismiss() ? router.dismissTo('/') : router.replace('/'));
    go(destById(k));
  };
  const groups = (['learn', 'academic', 'centre', 'connect', 'account'] as const).map(g => ({ group: g, items: visible(access, g) })).filter(g => g.items.length);
  const learn = visible(access, 'learn'), connect = visible(access, 'connect');
  const showFab = FAB_PATHS.has(path) && accessReady;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {accessReady ? <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', contentStyle: { backgroundColor: c.bg } }} /> : <View style={{ flex: 1, padding: 16, paddingTop: 90 }}><SkeletonList n={4} /></View>}
      {showFab ? <LearnConnect learn={learn} connect={connect} onGo={go} /> : null}
      <BubbleNav items={items} active={active} onPress={onNav} />
      <MoreDrawer open={more} onClose={() => setMore(false)} groups={groups} me={me} onGo={go} />
      <OfflineBanner />
    </View>
  );
}
