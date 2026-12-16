// Staff quiz overview: list per class, results link and activate/hide/delete. Creating questions (saveQuestion / importQuestions) is not in the app yet.
import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { myClasses } from '../../src/data/staff';
import { rows, where, orderBy } from '../../src/data/db';
import { ClassPicker } from '../../src/features/staff/ClassPicker';
import { Btn, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useToast } from '../../src/ui/Toast';
import { fmtDate, fmtTime } from '../../src/lib/dates';

export default function StaffQuizzes() {
  const { me, h } = useSession(); const toast = useToast(); const [cn, setCn] = useState<number | null>(null);
  const cls = useQuery('staff:classes', hh => myClasses(hh, me!));
  const q = useQuery<any[]>(`staff:quizzes:${cn}`, hh => rows(hh, 'quizzes', where('class_no', '==', cn), orderBy('created_at', 'desc')), { enabled: cn != null });
  const toggle = async (x: any) => { try { await h!.call('setQuizActive', { id: x.id, is_active: !x.is_active }); toast(x.is_active ? 'Quiz hidden from students.' : 'Quiz is now visible.', 'ok'); q.refresh(); } catch (e: any) { toast(e.message, 'err'); } };
  const del = (x: any) => Alert.alert('Delete quiz?', `“${x.title}” and its attempts will be removed.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await h!.call('deleteQuiz', { id: x.id }); toast('Deleted.', 'ok'); q.refresh(); } catch (e: any) { toast(e.message, 'err'); } } }]);
  return (
    <Page title="Quizzes" subtitle="Visibility and results" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      <ClassPicker classes={cls.data} value={cn} onChange={setCn} loading={cls.loading} />
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(x => (
        <Card key={x.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="head" style={{ flex: 1 }} numberOfLines={2}>{x.title}</T><Tag tone={x.is_active ? 'green' : 'grey'} label={x.is_active ? 'Visible' : 'Hidden'} /></View>
          <T v="small" muted>{[x.subject_name, `${x.duration_minutes} min`, x.end_at ? `Closes ${fmtDate(x.end_at)}, ${fmtTime(x.end_at)}` : ''].filter(Boolean).join(' · ')}</T>
          <View style={{ flexDirection: 'row', gap: 8 }}><Btn small kind="ghost" style={{ flex: 1 }} label={x.is_active ? 'Hide' : 'Show'} onPress={() => toggle(x)} /><Btn small kind="ghost" icon="trash-outline" label="Delete" onPress={() => del(x)} /></View>
        </Card>)) : <Card flat><Empty icon="help-circle-outline" title="No quizzes in this class" hint="Create quizzes and questions on the website for now." /></Card>}
    </Page>
  );
}
