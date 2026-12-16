import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { one, rows, where, orderBy } from '../../src/data/db';
import { Avatar, Card, Chips, Empty, ErrorBox, Page, Segmented, SkeletonList, T } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { num } from '../../src/lib/dates';

export default function QuizLeaderboard() {
  const { c } = useTheme(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0; const p = useLocalSearchParams<{ quiz?: string }>();
  const [mode, setMode] = useState<'quiz' | 'cum'>('quiz'); const [pick, setPick] = useState<string | undefined>(p.quiz);
  const quizzes = useQuery<any[]>('lb-quizzes', h => rows(h, 'quizzes', where('class_no', '==', classNo), where('is_active', '==', true), orderBy('created_at', 'desc')));
  const sel = pick ?? quizzes.data?.[0]?.id;
  const board = useQuery<any>(`lb:${mode}:${sel}`, h => (mode === 'quiz' ? one(h, `quiz_boards/${sel}`) : one(h, `class_boards/${classNo}`)), { enabled: mode === 'cum' || !!sel });
  const list: any[] = board.data?.rows ?? [];
  return (
    <Page title="Quiz Leaderboard" subtitle="Scores of your class" onRefresh={board.refresh} refreshing={board.refreshing}>
      <Segmented<'quiz' | 'cum'> value={mode} onChange={setMode} items={[{ key: 'quiz', label: 'Quiz' }, { key: 'cum', label: 'Cumulative' }]} />
      {mode === 'quiz' && quizzes.data?.length ? <Chips value={String(sel)} onChange={setPick} items={quizzes.data.slice(0, 12).map(q => ({ key: q.id, label: q.title }))} /> : null}
      {board.loading || quizzes.loading ? <SkeletonList n={4} /> : board.error ? <ErrorBox message={friendlyError(board.error)} onRetry={board.refresh} /> : list.length ? list.slice(0, 50).map(x => { const mine = x.student_id === me?.id; const score = mode === 'quiz' ? `${num(x.score)} / ${num(x.total_marks)}` : `${num(x.total_score)} / ${num(x.total_marks)}`; const pct = mode === 'quiz' ? (x.total_marks ? (x.score * 100) / x.total_marks : 0) : x.percentage;
        return <Card key={x.student_id} flat style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: mine ? c.yellowSoft : c.surface }}><T v="head" style={{ width: 38 }}>#{x.rank}</T><Avatar name={x.full_name} size={40} /><View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{x.full_name}{mine ? '  (You)' : ''}</T><T v="small" muted>{score}</T></View><T v="head">{num(pct)}%</T></Card>; })
        : <Card flat><Empty icon="podium-outline" title="No scores yet" hint="The leaderboard appears after the first quiz is attempted." /></Card>}
    </Page>
  );
}
