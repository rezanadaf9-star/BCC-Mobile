// One continuous horizontal rail of compact cards (Today's Lecture / Homework / Notes / Quiz). Sizes follow the supplied size reference
// (card ~74% of the screen so the next card peeks) and snapping follows the supplied scroll reference. Only permitted features render.
import React from 'react';
import { FlatList, Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../core/session';
import { dailyRail } from '../../core/features';
import { useQuery } from '../../data/hooks';
import { lecturesToday, materialsToday, quizzesFor, attemptsOf, quizState, quizLabel, subjects, subjectMap, type Lecture, type Material, type Quiz } from '../../data/student';
import type { Row } from '../../data/db';
import { fmtDate, fmtTime, bccDay } from '../../lib/dates';
import { Skeleton, T, Tag, type IconName } from '../../ui/kit';
import { useTheme } from '../../ui/theme-context';

type Kind = 'lectures' | 'homework' | 'notes' | 'quizzes';
const META: Record<Kind, { title: string; icon: IconName; tint: string; empty: string; list: string }> = {
  lectures: { title: "Today's Lecture", icon: 'videocam', tint: '#F9EC00', empty: 'No lecture uploaded today', list: '/(student)/lectures' },
  homework: { title: "Today's Homework", icon: 'book', tint: '#FFB74D', empty: 'No homework for today', list: '/(student)/homework' },
  notes: { title: "Today's Notes", icon: 'document-text', tint: '#81C784', empty: 'No notes uploaded today', list: '/(student)/notes' },
  quizzes: { title: "Today's Quiz", icon: 'help-circle', tint: '#90CAF9', empty: 'No quiz available right now', list: '/(student)/quizzes' },
};

function useCard(kind: Kind) {
  const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const subs = useQuery('subjects', h => subjects(h, classNo), { enabled: kind !== 'quizzes' });
  const names = subjectMap(subs.data ?? []);
  const q = useQuery<any>(`rail:${kind}`, async h => {
    if (kind === 'lectures') return lecturesToday(h, classNo);
    if (kind === 'quizzes') { const [qs, at] = await Promise.all([quizzesFor(h, classNo), attemptsOf(h, me!.id)]); return { qs, done: Object.fromEntries(at.map(a => [a.quiz_id, a])) }; }
    return materialsToday(h, kind, classNo);
  });
  return { ...q, names };
}

function Card({ kind, width }: { kind: Kind; width: number }) {
  const { c } = useTheme(); const router = useRouter(); const m = META[kind]; const { data, loading, error, names } = useCard(kind);
  let title = '', sub = '', extra = '', action = 'View all', onAction = () => router.push(m.list as any), tag: React.ReactNode = null, count = 0;
  if (kind === 'quizzes' && data) {
    const { qs, done } = data as { qs: Row<Quiz>[]; done: Record<string, any> };
    const open = qs.find(x => quizState(x, done) === 'open'); const soon = qs.find(x => quizState(x, done) === 'soon');
    const pick = open ?? soon;
    count = qs.filter(x => quizState(x, done) === 'open').length;
    if (pick) {
      title = pick.title; sub = `${pick.subject_name || 'All subjects'} · ${pick.duration_minutes} min`;
      if (open) { action = 'Attempt now'; onAction = () => router.push(`/quiz/${open.id}` as any); tag = <Tag tone="green" label={quizLabel(open)} />; }
      else { extra = pick.start_at ? `Starts ${fmtDate(pick.start_at)}, ${fmtTime(pick.start_at)}` : ''; tag = <Tag tone="grey" label="Upcoming" />; }
    }
  } else if (kind === 'lectures' && data) {
    const l = (data as Row<Lecture>[]); count = l.length; const f = l[0];
    if (f) { title = f.title; sub = [names.get(f.subject_id ?? '') || f.subject_name, fmtTime(f.scheduled_at || f.created_at)].filter(Boolean).join(' · '); action = 'Watch'; onAction = () => router.push(`/(student)/lectures/${f.id}` as any); if (f.live_status === 'live') tag = <Tag tone="red" label="LIVE" />; }
  } else if (data) {
    const l = data as Row<Material>[]; count = l.length; const f = l[0];
    if (f) {
      title = f.title; sub = names.get(f.subject_id ?? '') || f.subject_name || '';
      if (kind === 'homework') { extra = f.due_date ? (f.due_date === bccDay() ? 'Due today' : `Due ${f.due_date}`) : 'Uploaded today'; tag = f.due_date && f.due_date < bccDay() ? <Tag tone="red" label="Past due" /> : <Tag tone="green" label="Open" />; }
      action = 'Open';
    }
  }
  return (
    <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${m.title}. ${title || m.empty}`}
      style={({ pressed }) => ({ width, height: 172, borderRadius: 22, backgroundColor: c.surface, padding: 14, borderWidth: 0.5, borderColor: c.border, elevation: 2, opacity: pressed ? 0.94 : 1, justifyContent: 'space-between' })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: m.tint, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={m.icon} size={20} color="#1C1565" /></View>
        <T v="bodyM" style={{ flex: 1 }} numberOfLines={1}>{m.title}</T>
        {count > 1 ? <Tag tone="navy" label={`+${count - 1} more`} /> : tag}
      </View>
      {loading ? <View style={{ gap: 8 }}><Skeleton h={16} w="80%" /><Skeleton h={12} w="55%" /></View>
        : error ? <T v="small" muted>Could not load. Pull down on Home to retry.</T>
        : title ? <View style={{ gap: 3 }}><T v="head" numberOfLines={2}>{title}</T>{sub ? <T v="small" muted numberOfLines={1}>{sub}</T> : null}{extra ? <T v="smallM" color={c.info} numberOfLines={1}>{extra}</T> : null}</View>
        : <View style={{ gap: 3 }}><T v="bodyM" muted>{m.empty}</T></View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T v="smallM" color={c.info}>{title ? action : 'View all'}</T><Ionicons name="arrow-forward" size={15} color={c.info} />
      </View>
    </Pressable>
  );
}

export function DailyRail() {
  const { access } = useSession(); const { width } = useWindowDimensions();
  const kinds = dailyRail(access) as Kind[];
  if (!kinds.length) return null; // nothing permitted: no gap is left behind
  const cw = Math.round(width * 0.74), gap = 12;
  return (
    <FlatList horizontal data={kinds} keyExtractor={k => k} showsHorizontalScrollIndicator={false} nestedScrollEnabled
      snapToInterval={cw + gap} decelerationRate="fast" snapToAlignment="start" disableIntervalMomentum
      contentContainerStyle={{ paddingHorizontal: 16, gap }} style={{ flexGrow: 0, marginHorizontal: -16 }}
      renderItem={({ item }) => <Card kind={item} width={cw} />} />
  );
}
