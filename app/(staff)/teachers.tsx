import React from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { teachersAll } from '../../src/data/staff';
import { Avatar, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';

export default function Teachers() {
  const { me } = useSession(); const q = useQuery<any[]>('admin:teachers', h => teachersAll(h));
  if (me && me.role !== 'admin') return <Redirect href="/(staff)" />;
  return (
    <Page title="Teachers" subtitle="Staff accounts" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={4} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(t => (
        <Card key={t.id} flat style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}><Avatar name={t.full_name} path={t.photo_path} size={46} /><View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{t.full_name}</T><T v="small" muted numberOfLines={1}>{t.login_id}</T></View><Tag tone={t.is_active === false ? 'grey' : 'green'} label={`${(t.teacher?.assignments ?? []).length} classes`} /></Card>)) : <Card flat><Empty icon="briefcase-outline" title="No teachers yet" hint="Teacher accounts are created from the website admin panel." /></Card>}
    </Page>
  );
}
