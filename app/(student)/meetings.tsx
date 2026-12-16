import React from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { Btn, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useToast } from '../../src/ui/Toast';
import { fmtIST } from '../../src/lib/dates';

export function MeetingList({ kind, title, subtitle }: { kind: string; title: string; subtitle: string }) {
  const { h, me } = useSession(); const toast = useToast();
  const q = useQuery<any[]>(`meetings:${kind}`, async hh => (await hh.call<any>('myMeetings', { kind })).meetings ?? []);
  const join = async (m: any) => {
    try { const { room } = await h!.call<{ room: string }>('joinMeeting', { id: m.id }); // the room name is only handed to invited people while the session is live
      await Linking.openURL(`https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName=${encodeURIComponent(JSON.stringify(me?.full_name ?? 'Student'))}`);
    } catch (e: any) { toast(e.message || 'Could not join this session.', 'err'); }
  };
  return (
    <Page title={title} subtitle={subtitle} back={kind === 'super15' ? true : false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={2} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(m => (
        <Card key={m.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}><T v="head" style={{ flex: 1 }}>{m.title}</T>{m.status === 'live' ? <Tag tone="red" label="LIVE" /> : <Tag tone="grey" label={m.status === 'ended' ? 'Ended' : 'Scheduled'} />}</View>
          <T v="small" muted>{[m.speaker, m.start_at ? fmtIST(m.start_at) : ''].filter(Boolean).join(' · ')}</T>
          {m.status === 'live' ? <Btn kind="yellow" icon="videocam" label="Join session" onPress={() => join(m)} /> : null}
        </Card>)) : <Card flat><Empty icon="videocam-outline" title="No sessions scheduled" hint="Sessions for your class will appear here." /></Card>}
    </Page>
  );
}
export default function Meetings() { const { kind } = useLocalSearchParams<{ kind?: string }>(); return kind === 'motivational' ? <MeetingList kind="motivational" title="Motivational Sessions" subtitle="Connecting Center" /> : <MeetingList kind="ptm" title="Parent-Teacher Meeting" subtitle="Connecting Center" />; }
