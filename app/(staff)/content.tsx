import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { myClasses, subjectsOf } from '../../src/data/staff';
import { rows, where, orderBy } from '../../src/data/db';
import { ClassPicker } from '../../src/features/staff/ClassPicker';
import { AddContentSheet } from '../../src/features/staff/AddContentSheet';
import { Btn, Card, Chips, Empty, ErrorBox, Page, Segmented, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useToast } from '../../src/ui/Toast';
import { fmtDate, fmtIST } from '../../src/lib/dates';
import { sourceLabel } from '../../src/lib/materials';

type Type = 'lectures' | 'notes' | 'homework';
export default function StaffContent() {
  const { me, h } = useSession(); const router = useRouter(); const toast = useToast();
  const [type, setType] = useState<Type>('lectures'); const [cn, setCn] = useState<number | null>(null); const [sub, setSub] = useState<string | null>(null); const [add, setAdd] = useState(false);
  const cls = useQuery('staff:classes', hh => myClasses(hh, me!));
  const subs = useQuery(`staff:subjects:${cn}`, hh => subjectsOf(hh, cn!), { enabled: cn != null });
  const subject = sub && subs.data?.some(s => s.id === sub) ? sub : subs.data?.[0]?.id ?? null;
  const list = useQuery<any[]>(`staff:content:${type}:${cn}:${subject}`, hh => rows(hh, type, where('class_no', '==', cn), where('subject_id', '==', subject), orderBy('created_at', 'desc')), { enabled: cn != null && !!subject });
  const del = (r: any) => Alert.alert('Delete?', `“${r.title}” will be removed for students.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await h!.call('deleteContent', { type, id: r.id }); toast('Deleted.', 'ok'); list.refresh(); } catch (e: any) { toast(e.message, 'err'); } } }]);
  const setStatus = async (r: any, status: string) => { try { await h!.call('lectureSetStatus', { id: r.id, status }); toast('Updated.', 'ok'); list.refresh(); } catch (e: any) { toast(e.message, 'err'); } };
  return (
    <Page title="Content" subtitle="Lectures, notes and homework" back={false} onRefresh={list.refresh} refreshing={list.refreshing}>
      <Segmented<Type> value={type} onChange={setType} items={[{ key: 'lectures', label: 'Lectures' }, { key: 'notes', label: 'Notes' }, { key: 'homework', label: 'Homework' }]} />
      <ClassPicker classes={cls.data} value={cn} onChange={setCn} loading={cls.loading} />
      {subs.data?.length ? <Chips value={String(subject)} onChange={setSub} items={subs.data.map(s => ({ key: s.id, label: s.name }))} /> : subs.loading ? null : cn != null ? <T v="small" muted>No subjects in this class yet.</T> : null}
      {subject && cn != null ? <Btn kind="yellow" icon="add-circle-outline" label={`Add ${type === 'lectures' ? 'lecture' : type}`} onPress={() => setAdd(true)} /> : null}
      {list.loading ? <SkeletonList n={3} /> : list.error ? <ErrorBox message={friendlyError(list.error)} onRetry={list.refresh} /> : list.data?.length ? list.data.map(r => (
        <Card key={r.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}><T v="head" style={{ flex: 1 }} numberOfLines={2}>{r.title}</T>{type === 'lectures' && r.live_status ? <Tag tone={r.live_status === 'live' ? 'red' : 'grey'} label={r.live_status} /> : null}</View>
          <T v="small" muted>{[type === 'homework' && r.due_date ? `Due ${r.due_date}` : fmtDate(r.created_at), sourceLabel[r.source_type]].filter(Boolean).join(' · ')}{r.scheduled_at ? ` · ${fmtIST(r.scheduled_at)}` : ''}</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Btn small kind="ghost" icon="open-outline" label="Open" onPress={() => router.push({ pathname: '/viewer', params: { item: JSON.stringify(r) } } as any)} />
            {type === 'lectures' && r.live_status === 'scheduled' ? <Btn small kind="ghost" label="Go live" onPress={() => setStatus(r, 'live')} /> : null}
            {type === 'lectures' && r.live_status === 'live' ? <Btn small kind="ghost" label="End" onPress={() => setStatus(r, 'ended')} /> : null}
            <Btn small kind="ghost" icon="trash-outline" label="Delete" onPress={() => del(r)} />
          </View>
        </Card>)) : subject ? <Card flat><Empty icon="cloud-upload-outline" title="Nothing uploaded yet" hint="Use the button above to publish the first one." /></Card> : null}
      {cn != null && subject ? <AddContentSheet open={add} onClose={() => setAdd(false)} type={type} classNo={cn} subjectId={subject} onDone={list.refresh} /> : null}
    </Page>
  );
}
