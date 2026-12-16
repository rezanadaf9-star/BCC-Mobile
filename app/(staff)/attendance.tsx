// Teacher/Admin attendance. Same contract as the website: getClassAttendance -> mark -> saveClassAttendance. Hidden entirely when attendance is off.
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { myClasses, studentsOf } from '../../src/data/staff';
import { ClassPicker } from '../../src/features/staff/ClassPicker';
import { Sheet } from '../../src/ui/Sheet';
import { Avatar, Btn, Card, Empty, ErrorBox, Page, SkeletonList, T, Tag, Chips } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { useToast } from '../../src/ui/Toast';
import { bccDay, shiftMonth } from '../../src/lib/dates';

type St = 'present' | 'absent' | null;
export default function StaffAttendance() {
  const { c } = useTheme(); const toast = useToast(); const { me, h, access, accessReady } = useSession(); const p = useLocalSearchParams<{ class?: string }>();
  const today = bccDay(); const [cn, setCn] = useState<number | null>(p.class ? Number(p.class) : null); const [date, setDate] = useState(today);
  const cls = useQuery('staff:classes', hh => myClasses(hh, me!));
  const roster = useQuery(`att:roster:${cn}`, hh => studentsOf(hh, cn!, 'active'), { enabled: cn != null });
  const rec = useQuery<any>(`att:rec:${cn}:${date}`, hh => hh.call('getClassAttendance', { class_no: cn, date }), { enabled: cn != null });
  const [state, setState] = useState<Record<string, St>>({}); const [saving, setSaving] = useState(false); const [low, setLow] = useState<any | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- local editable copy of the server record
  useEffect(() => { setState({ ...(rec.data?.marks ?? {}) }); }, [rec.data]);
  if (accessReady && !access.attendanceGlobal) return <Redirect href="/(staff)" />;
  const holiday = rec.data?.calendar?.status === 'holiday'; const list = roster.data ?? [];
  const pr = list.filter(s => state[s.id] === 'present').length, ab = list.filter(s => state[s.id] === 'absent').length;
  const mark = (id: string, s: 'present' | 'absent') => setState(o => ({ ...o, [id]: o[id] === s ? null : s })); // tap again to undo
  const save = async () => { setSaving(true); try { await h!.call('saveClassAttendance', { class_no: cn, date, rows: list.map(s => ({ student_id: s.id, status: state[s.id] ?? null })) }); toast(`Attendance updated for ${date}.`, 'ok'); rec.refresh(); } catch (e: any) { toast(e.message, 'err'); } finally { setSaving(false); } }; // server confirms before any success message
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(Date.parse(today + 'T12:00:00Z') - i * 864e5).toISOString().slice(0, 10));
  return (
    <Page title="Attendance" subtitle="Mark and update" back={false} padBottom={170} onRefresh={async () => { await Promise.all([roster.refresh(), rec.refresh()]); }} refreshing={rec.refreshing}>
      <ClassPicker classes={cls.data} value={cn} onChange={setCn} loading={cls.loading} />
      <Chips value={date} onChange={setDate} items={days.map((d, i) => ({ key: d, label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.slice(8) + '/' + d.slice(5, 7) }))} />
      <View style={{ flexDirection: 'row', gap: 8 }}><Tag tone="green" label={`Present ${pr}`} /><Tag tone="red" label={`Absent ${ab}`} /><Tag tone="grey" label={`Not marked ${list.length - pr - ab}`} /></View>
      {holiday ? <Card flat style={{ backgroundColor: c.yellowSoft }}><T v="bodyM">Holiday · {rec.data.calendar.title || 'Holiday'}</T><T v="small" muted>Attendance cannot be marked on a holiday.</T></Card> : null}
      {roster.loading || rec.loading ? <SkeletonList n={5} /> : roster.error || rec.error ? <ErrorBox message={friendlyError(roster.error || rec.error)} onRetry={rec.refresh} /> : list.length ? list.map(s => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 16, padding: 10, borderWidth: 0.5, borderColor: c.border }}>
          <Avatar name={s.name} path={s.photo_path} size={40} /><View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{s.name}</T><T v="small" muted>Roll {s.roll || '—'}</T></View>
          {(['present', 'absent'] as const).map(k => <Pressable key={k} disabled={holiday} onPress={() => mark(s.id, k)} accessibilityRole="button" accessibilityLabel={`${k} ${s.name}`} accessibilityState={{ selected: state[s.id] === k }} style={{ width: 48, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: state[s.id] === k ? (k === 'present' ? c.success : c.danger) : c.surfaceAlt, opacity: holiday ? 0.4 : 1 }}><T v="head" color={state[s.id] === k ? '#fff' : c.textMuted}>{k === 'present' ? 'P' : 'A'}</T></Pressable>)}
        </View>)) : <Card flat><Empty icon="people-outline" title="No active students in this class yet." /></Card>}
      <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind="ghost" style={{ flex: 1 }} icon="alert-circle-outline" label="Low attendance" onPress={async () => { try { setLow(await h!.call('lowAttendance', { class_no: cn, from: date.slice(0, 7) + '-01', to: date })); } catch (e: any) { toast(e.message, 'err'); } }} /><Btn style={{ flex: 2 }} kind="yellow" label="UPDATE ATTENDANCE" busy={saving} disabled={holiday || !list.length} onPress={save} /></View>
      <Sheet open={!!low} onClose={() => setLow(null)} title="Below 75% attendance">{low ? <><T v="small" muted>{date.slice(0, 7)} · {low.working_days} working days</T>{low.students?.length ? low.students.map((s: any) => <Card key={s.student_id ?? s.id} flat style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 12 }}><T v="bodyM" style={{ flex: 1 }}>{s.name ?? s.full_name}</T><Tag tone="red" label={`${Math.round(Number(s.percentage ?? s.pct))}%`} /></Card>) : <Empty icon="checkmark-done-outline" title="Everyone is at or above 75%" />}</> : null}</Sheet>
      <T v="cap" muted style={{ display: 'none' }}>{shiftMonth(date.slice(0, 7), 0)}</T>
    </Page>
  );
}
