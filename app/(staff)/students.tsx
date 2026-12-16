import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { myClasses, allClasses, studentsOf, type StudentRow } from '../../src/data/staff';
import { ClassPicker } from '../../src/features/staff/ClassPicker';
import { Sheet } from '../../src/ui/Sheet';
import { Avatar, Card, Chips, Divider, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { font } from '../../src/core/theme';

export default function Students() {
  const { c } = useTheme(); const { me } = useSession(); const p = useLocalSearchParams<{ class?: string }>();
  const [cn, setCn] = useState<number | null>(p.class ? Number(p.class) : null); const [st, setSt] = useState('active'); const [q, setQ] = useState(''); const [open, setOpen] = useState<StudentRow | null>(null);
  const cls = useQuery('staff:classes', h => myClasses(h, me!));
  const list = useQuery<StudentRow[]>(`staff:students:${cn}:${st}`, h => studentsOf(h, cn!, st === 'all' ? null : st), { enabled: cn != null });
  const shown = useMemo(() => (list.data ?? []).filter(s => !q.trim() || `${s.name} ${s.roll} ${s.login_id}`.toLowerCase().includes(q.trim().toLowerCase())), [list.data, q]);
  void allClasses;
  return (
    <Page title="Students" subtitle="Class roster" back={false} onRefresh={list.refresh} refreshing={list.refreshing}>
      <ClassPicker classes={cls.data} value={cn} onChange={setCn} loading={cls.loading} />
      <Chips value={st} onChange={setSt} items={[{ key: 'active', label: 'Active' }, { key: 'paused', label: 'Paused' }, { key: 'left', label: 'Left' }, { key: 'all', label: 'All' }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, height: 46, gap: 8 }}><Ionicons name="search" size={18} color={c.textMuted} /><TextInput value={q} onChangeText={setQ} placeholder="Search name, roll or ID" placeholderTextColor={c.textMuted} style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 15 }} /></View>
      {list.loading ? <SkeletonList n={5} /> : list.error ? <ErrorBox message={friendlyError(list.error)} onRetry={list.refresh} /> : shown.length ? shown.map(s => (
        <Pressable key={s.id} onPress={() => setOpen(s)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 16, padding: 12, borderWidth: 0.5, borderColor: c.border }}><Avatar name={s.name} path={s.photo_path} size={44} /><View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{s.name}</T><T v="small" muted>Roll {s.roll || '—'} · {s.login_id}</T></View>{s.status !== 'active' ? <Tag tone="grey" label={s.status} /> : null}</Pressable>)) : <Card flat><Empty icon="people-outline" title="No students found" /></Card>}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name}>{open ? <Card flat>{[['Student ID', open.login_id], ['Roll number', open.roll], ['Admission no.', open.admission_no], ['Father', open.father], ['Phone', open.phone], ['Status', open.status]].filter(([, v]) => v).map(([k, v], i) => <View key={String(k)}>{i ? <Divider /> : null}<View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}><T v="small" muted>{k}</T><T v="bodyM" selectable>{String(v)}</T></View></View>)}</Card> : null}</Sheet>
    </Page>
  );
}
