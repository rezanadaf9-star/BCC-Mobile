// Student Home. Order (as approved): header -> welcome card -> ONE horizontal daily rail -> overview -> library -> the rest.
import React, { useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../src/core/session';
import { canUse } from '../../src/core/features';
import { classLabel } from '../../src/core/classes';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { useUnread } from '../../src/data/notifications';
import type { DashboardData } from '../../src/data/student';
import { DailyRail } from '../../src/features/home/DailyRail';
import { AccountSheet } from '../../src/features/AccountSheet';
import { ResultPopup } from '../../src/features/ResultPopup';
import { Avatar, Card, Empty, Skeleton, T, Tag, SectionTitle, Divider } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { relDate, num } from '../../src/lib/dates';
import { NAV_SPACE } from '../../src/ui/BubbleNav';

const QUOTES = ['You don’t have to be great to start, but you have to start to be great.', 'Small steps every day add up to big results.', 'Mistakes are proof that you are trying.'];
const SUBLINE = ['Your hard work today will lead to a better tomorrow.', 'Open one chapter today. That is enough to begin.', 'Check your wrong answers and learn from each one.'];

export default function Home() {
  const { c } = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets();
  const { me, access } = useSession(); const { unread } = useUnread(); const [sheet, setSheet] = useState(false);
  const has = (k: Parameters<typeof canUse>[1]) => canUse(access, k);
  const dash = useQuery<DashboardData>('dashboard', h => h.call('studentDashboard', {}), { enabled: ['marks', 'attendance', 'announcements'].some(k => has(k as any)) });
  const counts = useQuery<Record<string, number | null>>('library', h => h.call('studentPortalCounts', { kind: 'library' }), { enabled: ['lectures', 'notes', 'homework'].some(k => has(k as any)) });
  if (!me) return null;
  const qi = new Date().getDate() % QUOTES.length;
  // Library card: the label is "Notes" and it opens the Notes screen (NOT Study Notes / eNotes), as requested.
  const lib = ([['Lectures', 'lectures', '/(student)/lectures'], ['Notes', 'notes', '/(student)/notes'], ['Homework', 'homework', '/(student)/homework']] as const).filter(([, k]) => has(k));
  const d = dash.data;
  const stat = (icon: React.ComponentProps<typeof Ionicons>['name'], value: string, label: string, to: string) => (
    <Pressable key={label} onPress={() => router.push(to as any)} style={{ flex: 1, backgroundColor: c.surface, borderRadius: 18, padding: 12, gap: 6, borderWidth: 0.5, borderColor: c.border }} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={18} color={c.text} /></View>
      <T v="head" numberOfLines={1} adjustsFontSizeToFit>{value}</T><T v="small" muted numberOfLines={1}>{label}</T>
    </Pressable>);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 16, paddingBottom: NAV_SPACE + 90, gap: 16 }}
      refreshControl={<RefreshControl refreshing={dash.refreshing} onRefresh={async () => { await Promise.all([dash.refresh(), counts.refresh()]); }} colors={[c.navDeep]} progressBackgroundColor={c.surface} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Open profile and accounts"><Avatar name={me.full_name} path={me.photo_path} size={46} /></Pressable>
        <View style={{ flex: 1 }}><T v="small" muted>{me.student ? classLabel(me.student.class_no) : ''}</T><T v="head" numberOfLines={1}>{me.full_name}</T></View>
        <Pressable onPress={() => router.push('/(student)/notifications' as any)} hitSlop={8} accessibilityRole="button" accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 0.5, borderColor: c.border }}>
          <Ionicons name="notifications-outline" size={22} color={c.text} />
          {unread ? <View style={{ position: 'absolute', top: 6, right: 6, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}><T v="cap" color="#fff" style={{ fontSize: 10 }}>{unread > 9 ? '9+' : unread}</T></View> : null}
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', backgroundColor: c.navDeep, borderRadius: 26, overflow: 'hidden', minHeight: 150 }}>
        <View style={{ flex: 3, padding: 18, justifyContent: 'center', gap: 8 }}>
          <Tag label={`Hello, ${me.full_name.split(' ')[0]}`} />
          <T v="head" color="#fff" style={{ fontSize: 16.5, lineHeight: 23 }}>{QUOTES[qi]}</T>
          <T v="small" color="rgba(255,255,255,0.72)">{SUBLINE[qi]}</T>
        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end', paddingRight: 6 }}><Image source={require('../../assets/images/student-illustration.png')} style={{ width: '100%', height: 140 }} resizeMode="contain" /></View>
      </View>

      <DailyRail />

      {has('marks') ? (dash.loading ? <View style={{ flexDirection: 'row', gap: 10 }}>{[0, 1, 2].map(i => <Skeleton key={i} h={104} r={18} style={{ flex: 1 }} />)}</View> : d ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {stat('analytics-outline', d.marks ? `${num(d.marks.pct)}%` : '—', 'Overall', '/(student)/marks')}
          {stat('podium-outline', d.marks ? `${d.marks.rank}/${d.class_size || d.marks.rank}` : '—', 'Class rank', '/(student)/class-students')}
          {stat('star-outline', d.marks ? `${num(d.marks.total_om)}/${num(d.marks.total_fm)}` : '—', 'Total marks', '/(student)/marks')}
        </View>) : dash.error ? <Card flat><T v="small" muted>{friendlyError(dash.error)}</T></Card> : null) : null}

      {lib.length ? (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="library-outline" size={22} color={c.text} /><T v="head">Library</T></View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {lib.map(([label, key, to]) => (
              <Pressable key={key} onPress={() => router.push(to as any)} accessibilityRole="button" accessibilityLabel={`${label}: ${counts.data?.[key] ?? 'unavailable'}`} style={{ flex: 1, backgroundColor: c.yellowSoft, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 2 }}>
                <T v="title">{counts.loading ? '…' : counts.data?.[key] ?? '—'}</T><T v="small" muted>{label}</T>
              </Pressable>))}
          </View>
        </Card>) : null}

      {has('attendance') ? (
        <Card onPress={() => router.push('/(student)/attendance' as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="calendar-outline" size={22} color={c.text} /></View>
          <View style={{ flex: 1 }}><T v="bodyM">Today’s attendance</T><T v="small" muted>{d?.attendance?.percentage != null ? `${num(d.attendance.percentage)}% overall` : 'See your calendar'}</T></View>
          {dash.loading ? <Skeleton h={28} w={96} r={14} /> : <Tag tone={d?.today === 'present' ? 'green' : d?.today ? 'red' : 'grey'} label={d?.today === 'present' ? '✓ Present' : d?.today ? '✕ Absent' : 'Not marked yet'} />}
        </Card>) : null}

      {has('marks') && d?.subjects?.length ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Subject-wise marks" action={{ label: 'All results', onPress: () => router.push('/(student)/marks' as any) }} />
          <Card flat>{d.subjects.map((s, i) => { const p = s.fm ? Math.round((s.om * 100) / s.fm) : 0; return (
            <View key={s.name}>{i ? <Divider /> : null}
              <View style={{ paddingVertical: 10, gap: 6 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="bodyM" style={{ flex: 1 }} numberOfLines={1}>{s.name}</T><T v="smallM" muted>{num(s.om)} / {num(s.fm)} · {p}%</T></View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surfaceAlt }}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, p)}%`, backgroundColor: p >= 60 ? c.success : p >= 33 ? c.yellow : c.danger }} /></View></View>
            </View>); })}</Card>
        </View>) : null}

      {has('announcements') ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Recent announcements" action={{ label: 'View all', onPress: () => router.push('/(student)/announcements' as any) }} />
          {dash.loading ? <Skeleton h={64} r={16} /> : d?.notices?.length ? d.notices.map((n, i) => (
            <Card key={i} flat onPress={() => router.push('/(student)/announcements' as any)} style={{ gap: 4, backgroundColor: c.yellowSoft }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="bodyM" style={{ flex: 1 }} numberOfLines={2}>{n.title}</T><T v="small" muted>{relDate(n.publish_at)}</T></View>{n.headline ? <T v="small" muted numberOfLines={2}>{n.headline}</T> : null}</Card>))
            : <Card flat><Empty icon="megaphone-outline" title="No announcements right now" /></Card>}
        </View>) : null}

      {has('marks') && d?.top?.length ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Class top performers" action={{ label: 'Full list', onPress: () => router.push('/(student)/class-students' as any) }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} style={{ marginHorizontal: -16 }} nestedScrollEnabled>
            <View style={{ width: 4 }} />
            {d.top.map(t => (<View key={t.rank + t.name} style={{ width: 96, alignItems: 'center', gap: 4 }}><Avatar name={t.name} path={t.photo_path} size={56} /><T v="smallM" numberOfLines={1} style={{ textAlign: 'center' }}>{t.name}</T><T v="small" muted>{num(t.pct)}%</T></View>))}
            <View style={{ width: 4 }} />
          </ScrollView>
        </View>) : null}

      <AccountSheet open={sheet} onClose={() => setSheet(false)} profileRoute="/(student)/profile" />
      <ResultPopup />
    </ScrollView>
  );
}
