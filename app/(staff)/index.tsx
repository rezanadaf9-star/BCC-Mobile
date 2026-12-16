import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { myClasses } from '../../src/data/staff';
import { AccountSheet } from '../../src/features/AccountSheet';
import { Avatar, Card, Empty, Skeleton, T, Tag, SectionTitle } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { inr } from '../../src/lib/dates';
import { NAV_SPACE } from '../../src/ui/BubbleNav';
import { classLabel } from '../../src/core/classes';

export default function StaffHome() {
  const { c } = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets(); const { me, access } = useSession(); const [sheet, setSheet] = useState(false);
  const admin = me?.role === 'admin';
  const stats = useQuery<any>('staff:stats', h => h.call('dashboardStats', {}));
  const cls = useQuery('staff:classes', h => myClasses(h, me!));
  if (!me) return null; const d = stats.data;
  const stat = (icon: React.ComponentProps<typeof Ionicons>['name'], v: string | number, l: string) => <Card key={l} flat style={{ width: '48%', flexGrow: 1, gap: 6, padding: 12 }}><View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={18} color={c.text} /></View><T v="head">{v}</T><T v="small" muted>{l}</T></Card>;
  const quick: [string, React.ComponentProps<typeof Ionicons>['name'], string][] = [['Students', 'people-outline', '/(staff)/students'], ...(access.attendanceGlobal ? [['Attendance', 'calendar-outline', '/(staff)/attendance'] as [string, any, string]] : []), ['Content', 'albums-outline', '/(staff)/content'], ['Quizzes', 'help-circle-outline', '/(staff)/quizzes'], ...(admin ? [['Announcements', 'megaphone-outline', '/(staff)/announcements'] as [string, any, string], ['Classes & features', 'school-outline', '/(staff)/classes'] as [string, any, string]] : [])];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 16, paddingBottom: NAV_SPACE + 30, gap: 16 }} refreshControl={<RefreshControl refreshing={stats.refreshing} onRefresh={async () => { await Promise.all([stats.refresh(), cls.refresh()]); }} colors={[c.navDeep]} progressBackgroundColor={c.surface} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Open profile and accounts"><Avatar name={me.full_name} path={me.photo_path} size={46} /></Pressable>
        <View style={{ flex: 1 }}><T v="small" muted>{admin ? 'Administrator' : 'Teacher'}</T><T v="head" numberOfLines={1}>{me.full_name}</T></View>
      </View>
      <View style={{ backgroundColor: c.navDeep, borderRadius: 26, padding: 18, gap: 8 }}><Tag label={admin ? 'Admin panel' : 'Teacher panel'} /><T v="head" color="#fff" style={{ fontSize: 18, lineHeight: 25 }}>{admin ? 'Manage students, teachers, classes and content.' : 'Your classes, attendance and uploads in one place.'}</T></View>
      <SectionTitle title="Overview" />
      {stats.loading ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{[0, 1, 2, 3].map(i => <Skeleton key={i} h={96} r={18} style={{ width: '48%', flexGrow: 1 }} />)}</View> : d ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {stat('people', d.active, 'Active students')}{stat('person-remove-outline', d.other, 'Paused or left')}
          {admin ? stat('briefcase-outline', d.teachers ?? 0, 'Teachers') : null}{access.attendanceGlobal ? stat('checkmark-done', d.marked ? `${d.present}/${d.marked}` : '—', 'Present today') : null}
          {stat('help-circle-outline', d.quizzes ?? 0, 'Active quizzes')}{admin ? stat('wallet-outline', inr(d.collected_month || 0), 'Collected this month') : null}{admin ? stat('hourglass-outline', inr(d.pending || 0), 'Pending fees') : null}
        </View>) : <Card flat><T v="small" muted>{friendlyError(stats.error)}</T></Card>}
      <SectionTitle title="Quick actions" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{quick.map(([l, i, to]) => <Pressable key={l} onPress={() => router.push(to as any)} accessibilityRole="button" style={{ width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 16, padding: 14, borderWidth: 0.5, borderColor: c.border }}><Ionicons name={i} size={20} color={c.text} /><T v="bodyM" style={{ flex: 1 }} numberOfLines={1}>{l}</T></Pressable>)}</View>
      <SectionTitle title={admin ? 'Classes' : 'My classes'} />
      {cls.loading ? <Skeleton h={80} r={18} /> : cls.data?.length ? cls.data.map(k => <Card key={k.class_no} flat onPress={() => router.push(`${access.attendanceGlobal ? '/(staff)/attendance' : '/(staff)/students'}?class=${k.class_no}` as any)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}><View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><T v="head" color={c.onYellow}>{k.class_no > 0 ? k.class_no : classLabel(k.class_no).slice(0, 2)}</T></View><View style={{ flex: 1 }}><T v="bodyM">{k.label}</T><T v="small" muted>{k.students} active students</T></View><Ionicons name="chevron-forward" size={18} color={c.textMuted} /></Card>) : <Card flat><Empty icon="school-outline" title="No classes assigned" hint={admin ? 'Add classes under Classes & features.' : 'Ask the admin to assign your classes.'} /></Card>}
      {d?.recent?.length ? <><SectionTitle title="Recent uploads" />{d.recent.map((x: any, i: number) => <Card key={i} flat style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12 }}><Tag tone="grey" label={x.kind} /><T v="bodyM" style={{ flex: 1 }} numberOfLines={1}>{x.title}</T><T v="small" muted>{x.class_no > 0 ? `Class ${x.class_no}` : classLabel(x.class_no)}</T></Card>)}</> : null}
      <AccountSheet open={sheet} onClose={() => setSheet(false)} profileRoute="/(staff)/profile" />
    </ScrollView>
  );
}
