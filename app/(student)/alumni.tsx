import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, where, orderBy } from '../../src/data/db';
import { download } from '../../src/lib/files';
import { Avatar, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';

function AlumniPhoto({ path, name }: { path?: string; name: string }) {
  const { h } = useSession(); const [uri, setUri] = useState<string | null>(null);
  useEffect(() => { let on = true; if (path && h) download(h, path, '', 'alumni.jpg').then(u => on && setUri(u)).catch(() => {}); return () => { on = false; }; }, [path, h]);
  return uri ? <Image source={{ uri }} style={{ width: 64, height: 64, borderRadius: 32 }} accessibilityLabel={name} /> : <Avatar name={name} size={64} />;
}
export default function Alumni() {
  const q = useQuery<any[]>('alumni', h => rows(h, 'alumni', where('is_published', '==', true), orderBy('batch_year', 'desc'), orderBy('name')));
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Page title="Alumni Network" subtitle="Where our students are today" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(a => {
        const story = a.story || a.journey || a.personal_message || a.message; const on = open === a.id;
        return (
          <Card key={a.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
              <AlumniPhoto path={a.photo_path} name={a.name} />
              <View style={{ flex: 1, gap: 3 }}><T v="head" numberOfLines={2}>{a.name}</T>{a.batch_year ? <Tag tone="grey" label={`Batch ${a.batch_year}`} /> : null}{a.qualification || a.speciality ? <T v="small" muted numberOfLines={2}>{a.qualification || a.speciality}</T> : null}</View>
            </View>
            {story ? <><T v="body" numberOfLines={on ? undefined : 3}>{story}</T><Pressable onPress={() => setOpen(on ? null : a.id)} hitSlop={8}><T v="bodyM" color="#3558D6">{on ? 'Show less' : 'Read more'}</T></Pressable></> : null}
          </Card>); }) : <Card flat><Empty icon="school-outline" title="No alumni stories yet" /></Card>}
    </Page>
  );
}
