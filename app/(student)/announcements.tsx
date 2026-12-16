import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, setDoc } from '@react-native-firebase/firestore';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, one, where, orderBy, limit } from '../../src/data/db';
import { useUnread } from '../../src/data/notifications';
import { Card, Empty, ErrorBox, Page, Segmented, SkeletonList, T, Tag, Btn } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { fmtDate, relDate } from '../../src/lib/dates';

type Tab = 'ann' | 'not';
const ICON: Record<string, React.ComponentProps<typeof Ionicons>['name']> = { lecture: 'play-circle', note: 'book', homework: 'create', quiz: 'list', result: 'bar-chart', announcement: 'megaphone', ptm: 'videocam', live: 'radio', general: 'notifications', meeting: 'videocam' };
const ROUTE: Record<string, string> = { lecture: '/(student)/lectures', note: '/(student)/notes', homework: '/(student)/homework', quiz: '/(student)/quizzes', result: '/(student)/marks', announcement: '/(student)/announcements', ptm: '/(student)/meetings?kind=ptm', meeting: '/(student)/meetings?kind=ptm', live: '/(student)/lectures' };
export default function Announcements() {
  const { c } = useTheme(); const router = useRouter(); const { me, h } = useSession(); const { clear, reload } = useUnread();
  const p = useLocalSearchParams<{ tab?: string }>(); const [tab, setTab] = useState<Tab>(p.tab === 'not' ? 'not' : 'ann'); const classNo = me?.student?.class_no ?? 0;
  const ann = useQuery<any[]>('announcements', async hh => { const now = new Date().toISOString(); const parts = await Promise.all([null, classNo].map(t => rows(hh, 'announcements', where('is_active', '==', true), where('target_class', '==', t), orderBy('publish_at', 'desc'), limit(30)))); return parts.flat().filter(a => a.publish_at <= now).sort((a, b) => b.publish_at.localeCompare(a.publish_at)); }, { enabled: tab === 'ann' });
  const not = useQuery<{ list: any[]; read: string[] }>('notifications', async hh => {
    const aud = ['all', `class_${classNo}`, `user_${me!.id}`];
    const list = await rows(hh, 'notifications', where('audience', 'array-contains-any', aud), orderBy('created_at', 'desc'), limit(50));
    const seen = (await one<any>(hh, `users/${me!.id}`).catch(() => null))?.last_notif_seen_at ?? '';
    const reads = await rows(hh, `users/${me!.id}/notif_reads`).catch(() => []);
    return { list, read: [...new Set([...reads.map(r => r.id), ...list.filter(x => seen && x.created_at <= seen).map(x => x.id)])] };
  }, { enabled: tab === 'not' });
  const [localRead, setLocalRead] = useState<Set<string>>(new Set());
  const isRead = (id: string) => localRead.has(id) || !!not.data?.read.includes(id);
  const open = async (x: any) => {
    setLocalRead(s => new Set(s).add(x.id)); // optimistic: marking read is low-risk and reversible on refresh
    try { await setDoc(doc(h!.db, 'users', me!.id, 'notif_reads', x.id), { notif_created_at: x.created_at, read_at: new Date().toISOString() }); reload(); } catch { /* shown as unread again on refresh */ }
    router.push((ROUTE[x.kind] || '/(student)/announcements') as any);
  };
  const markAll = async () => { try { await h!.call('markNotificationsSeen', {}); clear(); not.refresh(); } catch { /* ignore */ } };
  return (
    <Page title="Announcements" subtitle="Notices and notifications" back onRefresh={tab === 'ann' ? ann.refresh : not.refresh} refreshing={tab === 'ann' ? ann.refreshing : not.refreshing}>
      <Segmented<Tab> value={tab} onChange={setTab} items={[{ key: 'ann', label: 'Announcements' }, { key: 'not', label: 'Notifications' }]} />
      {tab === 'ann' ? (ann.loading ? <SkeletonList n={3} /> : ann.error ? <ErrorBox message={friendlyError(ann.error)} onRetry={ann.refresh} /> : ann.data?.length ? ann.data.map(a => {
        const imp = ['yellow', 'red', 'orange'].includes(a.accent);
        return <Card key={a.id} style={{ gap: 6, borderLeftWidth: imp ? 5 : 0.5, borderLeftColor: imp ? c.yellow : c.border }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}><T v="head" style={{ flex: 1 }}>{a.title}</T>{imp ? <Tag label="Important" /> : null}</View>{a.headline ? <T v="bodyM">{a.headline}</T> : null}<T v="body" selectable>{a.body}</T><T v="small" muted>{fmtDate(a.publish_at)}</T></Card>; })
        : <Card flat><Empty icon="megaphone-outline" title="No announcements" hint="New notices from the centre will appear here." /></Card>)
      : (not.loading ? <SkeletonList n={4} /> : not.error ? <ErrorBox message={friendlyError(not.error)} onRetry={not.refresh} /> : not.data?.list.length ? (<>
        <Btn small kind="ghost" icon="checkmark-done" label="Mark all as read" onPress={markAll} />
        {not.data.list.map(x => { const r = isRead(x.id); return (
          <Pressable key={x.id} onPress={() => open(x)} accessibilityRole="button" accessibilityLabel={`${x.title}. ${r ? 'Read' : 'Unread'}`} style={{ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, backgroundColor: r ? c.surface : c.yellowSoft, borderWidth: 0.5, borderColor: c.border }}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: r ? c.surfaceAlt : c.yellow, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={ICON[x.kind] || 'notifications'} size={20} color={c.onYellow === c.text ? c.text : r ? c.text : c.onYellow} /></View>
            <View style={{ flex: 1 }}><T v="bodyM" numberOfLines={2}>{x.title}</T>{x.body ? <T v="small" muted numberOfLines={2}>{x.body}</T> : null}<T v="small" muted>{relDate(x.created_at)}</T></View>
          </Pressable>); })}
      </>) : <Card flat><Empty icon="notifications-outline" title="No notifications" hint="You are all caught up." /></Card>)}
    </Page>
  );
}
