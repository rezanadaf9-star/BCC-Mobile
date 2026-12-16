import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../../src/core/session';
import { classLabel } from '../../../src/core/classes';
import { useQuery, friendlyError } from '../../../src/data/hooks';
import { rows, where } from '../../../src/data/db';
import { Card, Chips, Empty, ErrorBox, Page, SkeletonList, T } from '../../../src/ui/kit';
import { useTheme } from '../../../src/ui/theme-context';
import { font } from '../../../src/core/theme';

export default function Enotes() {
  const { c } = useTheme(); const router = useRouter(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const [q, setQ] = useState(''); const [sub, setSub] = useState('all');
  const all = useQuery<any[]>('enotes', async h => {
    // same two simple queries as the website (rules cannot filter a mixed query): public notes + notes for students of this class
    const [pub, mine] = await Promise.all([rows(h, 'bcc_enotes_articles', where('visibility', '==', 'public')), rows(h, 'bcc_enotes_articles', where('class_no', '==', classNo), where('visibility', '==', 'students'))]);
    return [...new Map([...pub, ...mine].map(r => [r.id, r])).values()];
  });
  const list = useMemo(() => all.data ?? [], [all.data]);
  const subjects = useMemo(() => [...new Set(list.filter(r => r.class_no === classNo).map(r => r.subject_name).filter(Boolean))].sort() as string[], [list, classNo]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return list.filter(r => (r.class_no === classNo || r.visibility === 'public') && (sub === 'all' || r.subject_name === sub) && (!t || (r.search || `${r.title} ${r.chapter || ''} ${r.subject_name || ''}`).toLowerCase().includes(t)))
      .sort((a, b) => (a.class_no === classNo ? -1 : 1) - (b.class_no === classNo ? -1 : 1) || String(a.subject_name).localeCompare(b.subject_name) || String(a.chapter || '').localeCompare(String(b.chapter || ''), undefined, { numeric: true }) || String(a.title).localeCompare(b.title));
  }, [list, q, sub, classNo]);
  return (
    <Page title="Study Notes" subtitle="Learning Center" back={false} onRefresh={all.refresh} refreshing={all.refreshing}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, height: 48, gap: 8 }}>
        <Ionicons name="search" size={19} color={c.textMuted} /><TextInput value={q} onChangeText={setQ} placeholder="Search title, chapter or subject" placeholderTextColor={c.textMuted} style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15 }} autoCorrect={false} accessibilityLabel="Search Study Notes" />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={10}><Ionicons name="close-circle" size={18} color={c.textMuted} /></Pressable> : null}
      </View>
      {subjects.length > 1 ? <Chips value={sub} onChange={setSub} items={[{ key: 'all', label: 'All subjects' }, ...subjects.map(s => ({ key: s, label: s }))]} /> : null}
      {all.loading ? <SkeletonList n={4} /> : all.error ? <ErrorBox message={friendlyError(all.error)} onRetry={all.refresh} /> : shown.length ? shown.map(r => (
        <Card key={r.id} onPress={() => router.push(`/(student)/enotes/${r.id}` as any)} style={{ gap: 4 }}>
          <T v="cap" muted>{[classLabel(r.class_no), r.subject_name, r.chapter].filter(Boolean).join(' · ')}</T>
          <T v="head" numberOfLines={2}>{r.title}</T>
          {r.summary || r.description ? <T v="small" muted numberOfLines={2}>{r.summary || r.description}</T> : null}
        </Card>)) : <Card flat><Empty icon="reader-outline" title="No study notes found" hint={q ? 'Try a different word.' : 'Study notes for your class will appear here.'} /></Card>}
    </Page>
  );
}
