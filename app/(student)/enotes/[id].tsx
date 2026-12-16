// Study Notes reader (no Learn/Connect buttons here; one job: read).
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '../../../src/data/hooks';
import { one } from '../../../src/data/db';
import { Blocks, type Block } from '../../../src/features/enotes/Blocks';
import { Empty, ErrorBox, Page, SkeletonList, T } from '../../../src/ui/kit';
import { classLabel } from '../../../src/core/classes';

export default function EnoteReader() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { width } = useWindowDimensions();
  const a = useQuery<{ article: any; blocks: Block[] } | null>(`enote:${id}`, async h => {
    const [article, body] = await Promise.all([one(h, `bcc_enotes_articles/${id}`), one<{ blocks: Block[] }>(h, `bcc_enotes_articles/${id}/content/body`)]);
    return article && body ? { article, blocks: body.blocks } : null;
  });
  return (
    <Page title={a.data?.article.title ?? 'Study Notes'} subtitle={a.data ? [classLabel(a.data.article.class_no), a.data.article.subject_name, a.data.article.chapter].filter(Boolean).join(' · ') : undefined} onRefresh={a.refresh} refreshing={a.refreshing} padBottom={150}>
      {a.loading ? <SkeletonList n={3} /> : a.error ? <ErrorBox message="Could not open this note. Check your connection." onRetry={a.refresh} /> : !a.data ? <Empty icon="reader-outline" title="This study note is not available." /> : (
        <View>{a.data.article.title ? <T v="display" style={{ marginBottom: 6 }}>{a.data.article.title}</T> : null}<Blocks blocks={a.data.blocks ?? []} articleId={String(id)} width={width - 32} /></View>)}
    </Page>
  );
}
