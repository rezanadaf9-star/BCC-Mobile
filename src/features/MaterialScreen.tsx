// Notes and Homework share one screen: "today" first (as on the website), then browse by subject. Homework "today" = uploaded today OR due today.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../core/session';
import { useQuery, friendlyError } from '../data/hooks';
import { materialsToday, materialsBySubject, subjects, subjectMap, type Material } from '../data/student';
import type { Row } from '../data/db';
import { hasContent } from '../lib/materials';
import { fmtDate, bccDay } from '../lib/dates';
import { Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, Tag, Btn, SectionTitle } from '../ui/kit';
import { useTheme } from '../ui/theme-context';

export function MaterialScreen({ type }: { type: 'notes' | 'homework' }) {
  const { c } = useTheme(); const router = useRouter(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const [subject, setSubject] = useState<string>('today');
  const subs = useQuery('subjects', h => subjects(h, classNo)); const names = subjectMap(subs.data ?? []);
  const today = useQuery(`${type}:today`, h => materialsToday(h, type, classNo));
  const bySub = useQuery(`${type}:sub:${subject}`, h => materialsBySubject(h, type, classNo, subject), { enabled: subject !== 'today' });
  const active = subject === 'today' ? today : bySub; const hw = type === 'homework';
  const open = (m: Row<Material>) => router.push({ pathname: '/viewer', params: { item: JSON.stringify({ title: m.title, file_path: m.file_path, file_type: m.file_type, link_url: m.link_url, youtube_url: m.youtube_url, source_type: m.source_type, downloadable: m.downloadable }) } } as any);
  const item = (m: Row<Material>) => {
    const due = m.due_date; const late = hw && due && due < bccDay(); const ok = hasContent(m);
    return (
      <Card key={m.id} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={hw ? 'book' : 'document-text'} size={21} color={c.text} /></View>
          <View style={{ flex: 1, gap: 2 }}><T v="head" numberOfLines={3}>{m.title}</T><T v="small" muted>{[names.get(m.subject_id ?? '') || m.subject_name, fmtDate(m.created_at)].filter(Boolean).join(' · ')}</T></View>
          {hw && due ? <Tag tone={late ? 'red' : due === bccDay() ? 'yellow' : 'green'} label={late ? 'Past due' : due === bccDay() ? 'Due today' : `Due ${due}`} /> : null}
        </View>
        {m.instructions || m.description ? <T v="small" muted numberOfLines={4}>{m.instructions || m.description}</T> : null}
        {ok ? <Btn small kind="yellow" icon="open-outline" label={hw ? 'Open homework' : 'Open notes'} onPress={() => open(m)} /> : <T v="small" muted>No file attached.</T>}
      </Card>);
  };
  return (
    <Page title={hw ? 'Homework' : 'Notes'} subtitle="Learning Center" back={false} onRefresh={async () => { await Promise.all([active.refresh(), subs.refresh()]); }} refreshing={active.refreshing}>
      <Chips value={subject} onChange={setSubject} items={[{ key: 'today', label: 'Today' }, ...(subs.data ?? []).map(s => ({ key: s.id, label: s.name }))]} />
      <SectionTitle title={subject === 'today' ? (hw ? 'Uploaded or due today' : 'Uploaded today') : names.get(subject) || ''} />
      {active.loading ? <SkeletonList n={3} /> : active.error ? <ErrorBox message={friendlyError(active.error)} onRetry={active.refresh} /> : active.data?.length ? active.data.map(item)
        : <Card flat><Empty icon={hw ? 'book-outline' : 'document-text-outline'} title={subject === 'today' ? (hw ? 'No homework for today' : 'No notes uploaded today') : 'Nothing here yet'} hint={subject === 'today' ? 'Pick a subject above to see everything uploaded so far.' : undefined} /></Card>}
    </Page>
  );
}
