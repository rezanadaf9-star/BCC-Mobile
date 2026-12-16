import React, { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '../../../src/core/session';
import { useQuery, friendlyError } from '../../../src/data/hooks';
import { quizzesFor, attemptsOf, quizState, quizLabel, type Quiz, type Attempt } from '../../../src/data/student';
import type { Row } from '../../../src/data/db';
import { Btn, Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../../src/ui/kit';
import { fmtDate, fmtTime, num } from '../../../src/lib/dates';

export default function Quizzes() {
  const router = useRouter(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0; const [cat, setCat] = useState('all');
  const q = useQuery('quizzes', async h => { const [qs, at] = await Promise.all([quizzesFor(h, classNo), attemptsOf(h, me!.id)]); return { qs, done: Object.fromEntries(at.map((a: Attempt) => [a.quiz_id, a])) as Record<string, Attempt> }; });
  const cats = useMemo(() => [...new Set((q.data?.qs ?? []).map(x => quizLabel(x)))], [q.data]);
  const list = (q.data?.qs ?? []).filter(x => cat === 'all' || quizLabel(x) === cat);
  const start = (x: Row<Quiz>) => Alert.alert(x.title, `${x.duration_minutes} minutes. The timer starts as soon as you begin and the quiz opens in landscape. Leaving the app for more than 20 seconds submits it automatically.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Start', onPress: () => router.push(`/quiz/${x.id}` as any) }]);
  return (
    <Page title="Quizzes" subtitle="Practice and assessments" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {cats.length > 1 ? <Chips value={cat} onChange={setCat} items={[{ key: 'all', label: 'All' }, ...cats.map(k => ({ key: k, label: k }))]} /> : null}
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : list.length ? list.map(x => {
        const st = quizState(x, q.data!.done); const a = q.data!.done[x.id];
        return (
          <Card key={x.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}><T v="head" style={{ flex: 1 }} numberOfLines={3}>{x.title}</T><Tag tone={st === 'done' ? 'green' : st === 'open' ? 'yellow' : 'grey'} label={st === 'done' ? 'Completed' : st === 'open' ? 'Open' : st === 'soon' ? 'Upcoming' : 'Closed'} /></View>
            <T v="small" muted>{[quizLabel(x), x.subject_name, `${x.duration_minutes} min`].filter(Boolean).join(' · ')}</T>
            {st === 'soon' && x.start_at ? <T v="smallM" color="#3558D6">Starts {fmtDate(x.start_at)}, {fmtTime(x.start_at)}</T> : x.end_at && st === 'open' ? <T v="smallM" muted>Closes {fmtDate(x.end_at)}, {fmtTime(x.end_at)}</T> : null}
            {st === 'done' && a ? <T v="bodyM">Score: {num(a.score)} / {num(a.total_marks)}</T> : null}
            {st === 'open' ? <Btn kind="yellow" icon="play" label="Attempt quiz" onPress={() => start(x)} /> : st === 'done' ? <Btn small kind="ghost" icon="eye-outline" label="View result" onPress={() => router.push(`/quiz-result/${x.id}` as any)} /> : null}
          </Card>); }) : <Card flat><Empty icon="help-circle-outline" title="No quizzes yet" hint="Quizzes for your class will appear here." /></Card>}
    </Page>
  );
}
