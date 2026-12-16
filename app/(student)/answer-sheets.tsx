import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, where, orderBy } from '../../src/data/db';
import { Btn, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { fmtDate } from '../../src/lib/dates';

export default function AnswerSheets() {
  const router = useRouter(); const { me } = useSession();
  const q = useQuery<any[]>('answer-sheets', h => rows(h, 'answer_sheets', where('student_id', '==', me!.id), orderBy('created_at', 'desc')));
  return (
    <Page title="Answer Sheets" subtitle="Your checked copies" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(a => (
        <Card key={a.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="head" style={{ flex: 1 }} numberOfLines={2}>{a.title || a.exam_name || 'Answer sheet'}</T>{a.subject_name ? <Tag label={a.subject_name} /> : null}</View>
          <T v="small" muted>{[a.exam_name, fmtDate(a.created_at)].filter(Boolean).join(' · ')}</T>
          {a.file_path ? <Btn small kind="yellow" icon="open-outline" label="Open answer sheet" onPress={() => router.push({ pathname: '/viewer', params: { item: JSON.stringify({ title: a.title || 'Answer sheet', file_path: a.file_path, file_type: a.file_type }), bucket: 'answer-sheets' } } as any)} /> : null}
        </Card>)) : <Card flat><Empty icon="create-outline" title="No answer sheets yet" hint="Your teacher uploads checked copies here." /></Card>}
    </Page>
  );
}
