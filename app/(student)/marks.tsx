import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { one } from '../../src/data/db';
import { Avatar, Card, Chips, Empty, ErrorBox, Page, Segmented, SkeletonList, T, Tag, Btn } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { num } from '../../src/lib/dates';

type Tab = 'results' | 'exam' | 'cum';
export default function Marks() {
  const { c } = useTheme(); const router = useRouter(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const p = useLocalSearchParams<{ tab?: string }>(); const [tab, setTab] = useState<Tab>(p.tab === 'exam' || p.tab === 'cum' ? p.tab : 'results'); const [exN, setExN] = useState<number | null>(null);
  const sheet = useQuery<any>('gradesheet', async h => (await h.call<any>('getGradesheets', { class_no: classNo })).sheets?.[0] ?? null, { enabled: tab === 'results' });
  const lb = useQuery<any>('exam-lb', async h => { const sid = (await h.call<any>('currentSessionId', {})).id; return one(h, `exam_leaderboards/${sid}_${classNo}`); }, { enabled: tab !== 'results' });
  const ex = (sheet.data?.exams ?? []).filter((e: any) => e.declared); const last = ex[ex.length - 1];
  const exams = lb.data?.exams ?? []; const n = exN != null && exams.some((e: any) => e.n === exN) ? exN : exams[exams.length - 1]?.n;
  const rowsL: any[] = ((lb.data?.boards?.[n] ?? {})[tab === 'cum' ? 'cum' : 'exam'] ?? []).map((r: any) => ({ ...r, mine: r.student_id === me?.id }));
  const active = tab === 'results' ? sheet : lb;
  return (
    <Page title="Marks" subtitle="Declared results and class ranking" back={false} onRefresh={active.refresh} refreshing={active.refreshing}>
      <Segmented<Tab> value={tab} onChange={setTab} items={[{ key: 'results', label: 'My results' }, { key: 'exam', label: 'Exam' }, { key: 'cum', label: 'Cumulative' }]} />
      {tab === 'results' ? (sheet.loading ? <SkeletonList n={3} /> : sheet.error ? <ErrorBox message={friendlyError(sheet.error)} onRetry={sheet.refresh} /> : !ex.length ? <Card flat><Empty icon="stats-chart-outline" title="Results will appear here" hint="Your marks show up once an exam result is declared." /></Card> : (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[['Overall', `${num(last.cum_pct)}%`], ['Class rank', `#${last.cum_rank}`], ['Total', `${num(last.cum_om)}/${num(last.cum_fm)}`]].map(([l, v]) => <Card key={l} flat style={{ flex: 1, padding: 12, alignItems: 'center' }}><T v="head" adjustsFontSizeToFit numberOfLines={1}>{v}</T><T v="small" muted>{l}</T></Card>)}
          </View>
          {ex.map((e: any) => (
            <Card key={e.n} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T v="head" style={{ flex: 1 }}>{e.name}</T><Tag label={`${num(e.pct)}% · Rank ${e.rank}`} /></View>
              {(sheet.data.subjects ?? []).map((s: any) => { const cell = s.cells.find((x: any) => x.n === e.n); if (!cell) return null; const pc = cell.fm ? Math.round((cell.om * 100) / cell.fm) : 0; return (
                <View key={s.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}><T v="bodyM" style={{ flex: 1.4 }} numberOfLines={1}>{s.name}</T><T v="small" muted style={{ flex: 1, textAlign: 'right' }}>{num(cell.om)} / {num(cell.fm)}</T><T v="smallM" color={pc >= 33 ? c.success : c.danger} style={{ width: 46, textAlign: 'right' }}>{pc}%</T></View>); })}
            </Card>))}
          <Btn kind="ghost" icon="people-outline" label="Class students" onPress={() => router.push('/(student)/class-students' as any)} />
        </>)) : (
        lb.loading ? <SkeletonList n={4} /> : lb.error ? <ErrorBox message={friendlyError(lb.error)} onRetry={lb.refresh} /> : !rowsL.length ? <Card flat><Empty icon="trophy-outline" title="No leaderboard yet" hint="A leaderboard appears after an exam result is published." /></Card> : (
          <>
            <Chips value={String(n)} onChange={k => setExN(Number(k))} items={exams.map((e: any) => ({ key: String(e.n), label: e.name }))} />
            {rowsL.slice(0, 50).map((r: any) => (
              <Card key={r.student_id} flat style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: r.mine ? c.yellowSoft : c.surface, padding: 12 }}>
                <T v="head" style={{ width: 38 }}>#{r.rank}</T><Avatar name={r.name} path={r.photo_path} size={40} />
                <View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{r.name}{r.mine ? '  (You)' : ''}</T><T v="small" muted>{num(r.om)} / {num(r.fm)}</T></View><T v="head">{num(r.pct)}%</T>
              </Card>))}
          </>))}
    </Page>
  );
}
