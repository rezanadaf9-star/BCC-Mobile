import React from 'react';
import { View } from 'react-native';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { Avatar, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { num } from '../../src/lib/dates';

export default function BoardResults() {
  const q = useQuery<any>('board-results', h => h.call('boardResults', {}));
  const list: any[] = Array.isArray(q.data) ? q.data : q.data?.toppers ?? q.data?.results ?? q.data?.rows ?? [];
  const byYear = list.reduce((m: Record<string, any[]>, r) => { (m[String(r.year ?? r.batch_year ?? 'Results')] ||= []).push(r); return m; }, {});
  return (
    <Page title="Board Results" subtitle="Our toppers" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : list.length ? Object.keys(byYear).sort().reverse().map(y => (
        <View key={y} style={{ gap: 10 }}>
          <T v="head">{y}</T>
          {byYear[y].map((r, i) => (
            <Card key={i} flat style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
              <Avatar name={r.name} size={48} />
              <View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{r.name}</T><T v="small" muted>{[r.stream, r.title].filter(Boolean).join(' · ')}</T></View>
              {r.percentage != null || r.score != null ? <Tag label={r.percentage != null ? `${num(r.percentage)}%` : String(r.score)} /> : r.rank ? <Tag label={`#${r.rank}`} /> : null}
            </Card>))}
        </View>)) : <Card flat><Empty icon="ribbon-outline" title="No board results published" /></Card>}
    </Page>
  );
}
