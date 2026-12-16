import React, { useState } from 'react';
import { View } from 'react-native';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, where } from '../../src/data/db';
import { Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { bccDay } from '../../src/lib/dates';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export default function Timetable() {
  const { c } = useTheme(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const todayIdx = (new Date(Date.parse(bccDay() + 'T12:00:00Z')).getUTCDay() + 6) % 7; const [day, setDay] = useState(String(todayIdx + 1));
  const tt = useQuery<any[]>('timetable', h => rows(h, 'class_timetable', where('class_no', '==', classNo)));
  // holiday check for the chosen weekday of THIS week (same idea as the website)
  const dateOf = (i: number) => new Date(Date.parse(bccDay() + 'T12:00:00Z') + (i - todayIdx) * 864e5).toISOString().slice(0, 10);
  const hol = useQuery<Record<string, any>>(`tt-cal:${dateOf(0).slice(0, 7)}-${dateOf(6).slice(0, 7)}`, async h => { const ms = [...new Set([dateOf(0).slice(0, 7), dateOf(6).slice(0, 7)])]; const rs = await Promise.allSettled(ms.map(m => h.call<any>('attendanceMonth', { month: m }))); return Object.assign({}, ...rs.map(r => (r.status === 'fulfilled' ? r.value.calendar : {}))); });
  const i = Number(day) - 1; const date = dateOf(i); const h = hol.data?.[date]; const periods = (tt.data ?? []).filter(p => Number(p.day_of_week) === Number(day)).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)));
  return (
    <Page title="Class Schedule" subtitle="Your weekly timetable" back={false} onRefresh={tt.refresh} refreshing={tt.refreshing}>
      <Chips value={day} onChange={setDay} items={DAYS.slice(0, 6).map((d, k) => ({ key: String(k + 1), label: k === todayIdx ? `${d.slice(0, 3)} · Today` : d.slice(0, 3) }))} />
      <T v="head">{DAYS[i]} <T v="small" muted>{date}</T></T>
      {tt.loading ? <SkeletonList n={3} /> : tt.error ? <ErrorBox message={friendlyError(tt.error)} onRetry={tt.refresh} /> : h?.status === 'holiday' ? <Card flat><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Tag label="Holiday" /><T v="body">{h.title || 'No classes'}</T></View></Card> : periods.length ? periods.map(p => {
        const brk = /^break$/i.test(p.subject_name || '');
        return <Card key={p.id} flat style={{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: brk ? c.yellowSoft : c.surface }}>
          <View style={{ width: 74 }}><T v="smallM">{String(p.start_time || '').slice(0, 5)}</T><T v="small" muted>{String(p.end_time || '').slice(0, 5)}</T></View>
          <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: brk ? c.disabled : c.yellow }} />
          <View style={{ flex: 1 }}><T v="head">{p.subject_name}</T>{[p.teacher_name, p.room].filter(Boolean).length ? <T v="small" muted>{[p.teacher_name, p.room].filter(Boolean).join(' · ')}</T> : null}</View></Card>; }) : <Card flat><Empty icon="time-outline" title="No periods on this day" /></Card>}
    </Page>
  );
}
