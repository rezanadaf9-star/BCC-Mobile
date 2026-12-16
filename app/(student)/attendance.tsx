import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { Card, ErrorBox, Page, SkeletonList, T } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { monthKey, monthLabel, shiftMonth } from '../../src/lib/dates';

export default function Attendance() {
  const { c } = useTheme(); const [ym, setYm] = useState(monthKey());
  const sum = useQuery<any>('att:summary', h => h.call('attendanceSummary', {}));
  const cal = useQuery<any>(`att:${ym}`, h => h.call('attendanceMonth', { month: ym }));
  const [y, m] = ym.split('-').map(Number); const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const by = cal.data?.by_date ?? {}, calendar = cal.data?.calendar ?? {};
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => { const d = i - lead + 1; if (d < 1 || d > days) return null; const key = `${ym}-${String(d).padStart(2, '0')}`; const day = calendar[key]; const st = day?.status === 'holiday' ? 'holiday' : by[key]; return { d, st: ['present', 'absent', 'leave', 'holiday'].includes(st) ? st as string : '' }; });
  const col = (st: string) => st === 'present' ? c.success : st === 'absent' ? c.danger : st === 'leave' ? '#E0A800' : st === 'holiday' ? c.info : 'transparent';
  const s = sum.data; const pct = Math.max(0, Math.min(100, Number(s?.percentage) || 0));
  return (
    <Page title="Attendance" subtitle="Daily record and calendar" back={false} onRefresh={async () => { await Promise.all([sum.refresh(), cal.refresh()]); }} refreshing={cal.refreshing}>
      {sum.loading ? <SkeletonList n={1} /> : s ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 8, borderColor: pct >= 75 ? c.success : pct >= 50 ? '#E0A800' : c.danger, alignItems: 'center', justifyContent: 'center' }}><T v="head">{Math.round(pct)}%</T></View>
            <View style={{ flex: 1 }}><T v="head">Overall attendance</T><T v="small" muted>{s.working_days ?? '—'} working days so far</T></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>{[['Present', s.present, c.success], ['Absent', s.absent, c.danger], ['Leave', s.leave, '#E0A800']].map(([l, v, k]) => <View key={String(l)} style={{ flex: 1, backgroundColor: c.surfaceAlt, borderRadius: 14, padding: 10, alignItems: 'center' }}><T v="head" color={String(k)}>{v ?? '—'}</T><T v="small" muted>{l}</T></View>)}</View>
        </Card>) : <ErrorBox message="Could not load the attendance summary." onRetry={sum.refresh} />}
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => setYm(shiftMonth(ym, -1))} hitSlop={12} accessibilityLabel="Previous month"><Ionicons name="chevron-back" size={24} color={c.text} /></Pressable>
          <T v="head">{monthLabel(ym)}</T>
          <Pressable onPress={() => ym < monthKey() && setYm(shiftMonth(ym, 1))} hitSlop={12} accessibilityLabel="Next month"><Ionicons name="chevron-forward" size={24} color={ym < monthKey() ? c.text : c.disabled} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <T key={d} v="cap" muted style={{ flex: 1, textAlign: 'center' }}>{d}</T>)}</View>
        {cal.loading ? <SkeletonList n={1} /> : cal.error ? <T v="small" muted>{friendlyError(cal.error)}</T> : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {cells.map((x, i) => <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4 }}>{x ? <View accessible accessibilityLabel={`${x.d}, ${x.st || 'not marked'}`} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: x.st ? col(x.st) : 'transparent', borderWidth: x.st ? 0 : 1, borderColor: c.border }}><T v="smallM" color={x.st ? '#fff' : c.text}>{x.d}</T></View> : null}</View>)}
          </View>)}
        <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>{[['Present', c.success], ['Absent', c.danger], ['Leave', '#E0A800'], ['Holiday', c.info]].map(([l, k]) => <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: k }} /><T v="small" muted>{l}</T></View>)}</View>
      </Card>
    </Page>
  );
}
