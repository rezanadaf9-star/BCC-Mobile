import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../../src/core/session';
import { useQuery, friendlyError } from '../../../src/data/hooks';
import { lecturesToday, lecturesUpcoming, lecturesMissed, lecturesLive, lecturesBySubject, lectureById, subjects, subjectMap } from '../../../src/data/student';
import { LectureCard } from '../../../src/features/lectures/LectureCard';
import { Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, SectionTitle } from '../../../src/ui/kit';
import { useTheme } from '../../../src/ui/theme-context';

type View_ = 'today' | 'missed' | 'subjects' | 'saved';
export default function Lectures() {
  const { c } = useTheme(); const { me } = useSession(); const classNo = me?.student?.class_no ?? 0;
  const [view, setView] = useState<View_>('today'); const [subject, setSubject] = useState<string | null>(null);
  const subs = useQuery('subjects', h => subjects(h, classNo)); const names = subjectMap(subs.data ?? []);
  const today = useQuery('lec:today', h => lecturesToday(h, classNo));
  const upcoming = useQuery('lec:upcoming', h => lecturesUpcoming(h, classNo));
  const live = useQuery('lec:live', h => lecturesLive(h, classNo));
  const missed = useQuery('lec:missed', h => lecturesMissed(h, classNo), { enabled: view === 'missed' });
  const bySub = useQuery(`lec:sub:${subject}`, h => lecturesBySubject(h, classNo, subject!), { enabled: !!subject });
  const [savedIds, setSavedIds] = useState<string[]>([]);
  useFocusEffect(useCallback(() => { AsyncStorage.getItem(`bcc-saved-lectures:${me?.id}`).then(v => setSavedIds(JSON.parse(v || '[]'))).catch(() => {}); }, [me?.id]));
  const saved = useQuery(`lec:saved:${savedIds.join(',')}`, async h => (await Promise.all(savedIds.map(id => lectureById(h, id).catch(() => null)))).filter((l): l is NonNullable<typeof l> => !!l && l.class_no === classNo), { enabled: view === 'saved' });
  // eslint-disable-next-line react-hooks/set-state-in-effect -- leaving the subject tab clears the chosen subject
  useEffect(() => { if (view !== 'subjects') setSubject(null); }, [view]);
  const refreshAll = async () => { await Promise.all([today.refresh(), upcoming.refresh(), live.refresh(), subs.refresh()]); };
  const body = () => {
    if (view === 'today') return (
      <View style={{ gap: 14 }}>
        {live.data?.length ? <View style={{ gap: 10 }}><SectionTitle title="Live now" />{live.data.map(l => <LectureCard key={l.id} l={l} subject={names.get(l.subject_id ?? '')} />)}</View> : null}
        <SectionTitle title="Today’s lectures" />
        {today.loading ? <SkeletonList n={2} /> : today.error ? <ErrorBox message={friendlyError(today.error)} onRetry={today.refresh} /> : today.data?.length ? today.data.map(l => <LectureCard key={l.id} l={l} subject={names.get(l.subject_id ?? '')} />) : <Card flat><Empty icon="calendar-outline" title="No lectures today" hint="Nothing has been uploaded for today yet." action={{ label: 'See missed lectures', onPress: () => setView('missed') }} /></Card>}
        <SectionTitle title="Upcoming classes" />
        {upcoming.data?.length ? upcoming.data.map(l => <LectureCard key={l.id} l={l} subject={names.get(l.subject_id ?? '')} />) : upcoming.loading ? <SkeletonList n={1} /> : <Card flat><T v="small" muted>No upcoming classes.</T></Card>}
      </View>);
    if (view === 'missed') return missed.loading ? <SkeletonList n={3} /> : missed.error ? <ErrorBox message={friendlyError(missed.error)} onRetry={missed.refresh} /> : missed.data?.length ? <View style={{ gap: 10 }}>{missed.data.map(l => <LectureCard key={l.id} l={l} subject={names.get(l.subject_id ?? '')} />)}</View> : <Card flat><Empty icon="checkmark-done-outline" title="No missed lectures" hint="Earlier recorded lectures will appear here." /></Card>;
    if (view === 'saved') return saved.loading ? <SkeletonList n={2} /> : saved.data?.length ? <View style={{ gap: 10 }}>{saved.data.map(l => <LectureCard key={l.id} l={l} subject={names.get(l.subject_id ?? '')} />)}</View> : <Card flat><Empty icon="bookmark-outline" title="Nothing saved yet" hint="Open a lecture and tap Save. Saved lectures stay on this phone." /></Card>;
    if (subject) return (
      <View style={{ gap: 10 }}>
        <Pressable onPress={() => setSubject(null)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="chevron-back" size={18} color={c.info} /><T v="bodyM" color={c.info}>All subjects</T></Pressable>
        <SectionTitle title={names.get(subject) || 'Lectures'} />
        {bySub.loading ? <SkeletonList n={3} /> : bySub.data?.filter(l => l.live_status !== 'cancelled').length ? bySub.data!.filter(l => l.live_status !== 'cancelled').map(l => <LectureCard key={l.id} l={l} subject={names.get(subject)} />) : <Card flat><Empty icon="videocam-outline" title="No lectures in this subject yet" /></Card>}
      </View>);
    return subs.loading ? <SkeletonList n={3} /> : subs.data?.length ? (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {subs.data.map(s => (
          <Pressable key={s.id} onPress={() => setSubject(s.id)} accessibilityRole="button" style={{ width: '48%', flexGrow: 1, backgroundColor: c.surface, borderRadius: 18, padding: 14, minHeight: 92, justifyContent: 'space-between', borderWidth: 0.5, borderColor: c.border }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="book-outline" size={19} color={c.text} /></View><T v="bodyM" numberOfLines={2}>{s.name}</T>
          </Pressable>))}
      </View>) : <Card flat><Empty icon="book-outline" title="No subjects yet" /></Card>;
  };
  return (
    <Page title="Lectures" subtitle="Learning Center" back={false} onRefresh={refreshAll} refreshing={today.refreshing}>
      <Chips<View_> value={view} onChange={setView} items={[{ key: 'today', label: 'Today' }, { key: 'missed', label: 'Missed' }, { key: 'subjects', label: 'Subject-wise' }, { key: 'saved', label: 'Saved' }]} />
      {body()}
    </Page>
  );
}
