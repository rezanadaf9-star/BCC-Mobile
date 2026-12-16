import React, { useState } from 'react';
import { View } from 'react-native';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { useSession } from '../../src/core/session';
import { Avatar, Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { num } from '../../src/lib/dates';

type Sort = 'rank' | 'roll' | 'name';
export default function ClassStudents() {
  const { c } = useTheme(); const { me } = useSession(); const [sort, setSort] = useState<Sort>('rank');
  const q = useQuery<any[]>('class-students', h => h.call('classStudents', {}));
  const list = [...(q.data ?? [])].sort((a, b) => sort === 'name' ? String(a.name).localeCompare(b.name) : sort === 'roll' ? (a.roll == null ? 1e9 : Number(a.roll)) - (b.roll == null ? 1e9 : Number(b.roll)) : (b.pct || 0) - (a.pct || 0));
  return (
    <Page title="Class Students" subtitle="Rank and marks of your class" onRefresh={q.refresh} refreshing={q.refreshing}>
      <Chips<Sort> value={sort} onChange={setSort} items={[{ key: 'rank', label: 'By rank' }, { key: 'roll', label: 'By roll no.' }, { key: 'name', label: 'By name' }]} />
      {q.loading ? <SkeletonList n={5} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : list.length ? list.map(s => (
        <Card key={s.id} flat style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: s.id === me?.id ? c.yellowSoft : c.surface }}>
          <Avatar name={s.name} path={s.photo_path} size={44} />
          <View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{s.name}{s.id === me?.id ? '  (You)' : ''}</T><T v="small" muted>{s.roll != null && s.roll !== '' ? `Roll ${s.roll}` : ''}{s.quiz ? `${s.roll != null ? ' · ' : ''}Latest quiz ${num(s.quiz.score)}/${num(s.quiz.total)}` : ''}</T></View>
          {s.rank != null ? <View style={{ alignItems: 'flex-end', gap: 3 }}><Tag label={`#${s.rank}`} />{s.pct != null ? <T v="smallM" muted>{num(s.pct)}%</T> : null}</View> : null}
        </Card>)) : <Card flat><Empty icon="people-outline" title="No classmates to show" /></Card>}
    </Page>
  );
}
