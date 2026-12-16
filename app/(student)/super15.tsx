import React, { useEffect, useRef, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { collection, limit as fsLimit, onSnapshot, orderBy as fsOrderBy, query as fsQuery, where as fsWhere } from '@react-native-firebase/firestore';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, where, orderBy } from '../../src/data/db';
import { MeetingList } from './meetings';
import { Btn, Card, Empty, ErrorBox, Page, Segmented, SkeletonList, T } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { useToast } from '../../src/ui/Toast';
import { fmtIST } from '../../src/lib/dates';
import { font } from '../../src/core/theme';

type Tab = 'meet' | 'chat' | 'mat';
export default function Super15() {
  const { access } = useSession(); const [tab, setTab] = useState<Tab>('meet');
  if (!access.super15) return <Page title="Super 15" back={false} scroll={false}><Empty icon="lock-closed-outline" title="This section is only for Super 15 batch students." /></Page>;
  return tab === 'meet' ? <View style={{ flex: 1 }}><MeetingList kind="super15" title="Super 15" subtitle="Live classes" /><Tabs tab={tab} setTab={setTab} /></View> : tab === 'chat' ? <View style={{ flex: 1 }}><Chat /><Tabs tab={tab} setTab={setTab} /></View> : <View style={{ flex: 1 }}><Materials /><Tabs tab={tab} setTab={setTab} /></View>;
}
function Tabs({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) { return <View style={{ position: 'absolute', left: 16, right: 16, bottom: 118 }}><Segmented<Tab> value={tab} onChange={setTab} items={[{ key: 'meet', label: 'Live classes' }, { key: 'chat', label: 'Discussion' }, { key: 'mat', label: 'Materials' }]} /></View>; }
function Materials() {
  const router = useRouter(); const q = useQuery<any[]>('s15:materials', h => rows(h, 'super15_materials', where('kind', '==', 'material'), orderBy('created_at', 'desc')));
  return (
    <Page title="Super 15" subtitle="Materials" back={false} onRefresh={q.refresh} refreshing={q.refreshing} padBottom={190}>
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(m => <Card key={m.id} style={{ gap: 6 }}><T v="head">{m.title}</T>{m.description ? <T v="small" muted>{m.description}</T> : null}<Btn small kind="yellow" label="Open" onPress={() => router.push({ pathname: '/viewer', params: { item: JSON.stringify({ title: m.title, file_path: m.file_path, file_type: m.file_type, link_url: m.link_url, youtube_url: m.youtube_url }), bucket: 'bcc-content' } } as any)} /></Card>) : <Card flat><Empty icon="folder-open-outline" title="Nothing uploaded yet." /></Card>}
    </Page>
  );
}
function Chat() {
  const { c } = useTheme(); const { h, me } = useSession(); const toast = useToast(); const [msgs, setMsgs] = useState<any[] | null>(null); const [err, setErr] = useState(false); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const list = useRef<FlatList>(null);
  useEffect(() => { if (!h) return; return onSnapshot(fsQuery(collection(h.db, 'discussion_messages'), fsWhere('scope', '==', 'super15'), fsOrderBy('created_at', 'desc'), fsLimit(100)), s => { setErr(false); setMsgs(s.docs.map(d => ({ id: d.id, ...(d.data() as any) })).reverse()); }, () => setErr(true)); }, [h]);
  const send = async () => { const body = text.trim(); if (!body || busy) return; setBusy(true); try { await h!.call('postDiscussionMessage', { scope: 'super15', body }); setText(''); } catch (e: any) { toast(e.message || 'Could not send.', 'err'); } finally { setBusy(false); } };
  return (
    <Page title="Super 15" subtitle="Group discussion" back={false} scroll={false}>
      {err ? <ErrorBox message="Could not load messages. Reopen the discussion to try again." /> : !msgs ? <View style={{ padding: 16 }}><SkeletonList n={3} /></View> : (
        <FlatList ref={list} data={msgs} keyExtractor={m => m.id} contentContainerStyle={{ padding: 16, paddingBottom: 200, gap: 10 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={<Empty icon="chatbubbles-outline" title="No messages yet" hint="Start the conversation." />}
          renderItem={({ item: m }) => { const mine = m.author_id === me?.id || m.uid === me?.id; return <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', backgroundColor: mine ? c.yellow : c.surface, borderRadius: 18, padding: 10, borderWidth: mine ? 0 : 0.5, borderColor: c.border }}>{!mine ? <T v="cap" color={c.info}>{m.author_name || m.name || 'Student'}</T> : null}<T v="body" color={mine ? c.onYellow : c.text} selectable>{m.body}</T><T v="cap" muted style={{ fontSize: 10, alignSelf: 'flex-end' }}>{fmtIST(m.created_at)}</T></View>; }} />)}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 168, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={c.textMuted} maxLength={500} style={{ flex: 1, minHeight: 46, borderRadius: 23, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingHorizontal: 16, color: c.text, fontFamily: font.regular, fontSize: 15 }} />
        <Btn small kind="yellow" label="Send" onPress={send} busy={busy} disabled={!text.trim()} />
      </View>
    </Page>
  );
}
