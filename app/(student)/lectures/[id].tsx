// Lecture player. Layout per the approved reference + the rebuilt website page:
//   FIXED block (never covered by comments): 16:9 stage -> title -> [subject | type | Save] -> date
//   SCROLLING block underneath: "Ask Your Doubt" + composer + threaded comments.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../../src/core/session';
import { useQuery } from '../../../src/data/hooks';
import { lectureById, isRecorded } from '../../../src/data/student';
import { one } from '../../../src/data/db';
import { classify, hasContent } from '../../../src/lib/materials';
import { YouTubeStage } from '../../../src/ui/YouTubeStage';
import { Btn, Empty, Skeleton, T, Tag, ErrorBox } from '../../../src/ui/kit';
import { useTheme } from '../../../src/ui/theme-context';
import { Composer, Thread, ThreadLoading, useComments } from '../../../src/features/lectures/Discussion';
import { fmtIST } from '../../../src/lib/dates';
import { NAV_SPACE } from '../../../src/ui/BubbleNav';
import { useToast } from '../../../src/ui/Toast';
import type { Row } from '../../../src/data/db';

export default function LecturePlayer() {
  const { id } = useLocalSearchParams<{ id: string }>(); const { c } = useTheme(); const router = useRouter(); const ins = useSafeAreaInsets();
  const { me } = useSession(); const toast = useToast();
  const lec = useQuery(`lecture:${id}`, hh => lectureById(hh, String(id)));
  const subjId = lec.data?.subject_id; const subjName = useQuery<string | null>(`subject-name:${subjId}`, async hh => (await one<{ name: string }>(hh, `subjects/${subjId}`))?.name ?? null, { enabled: !!subjId && !lec.data?.subject_name });
  const { list, error, reload } = useComments(String(id));
  const [reply, setReply] = useState<Row<any> | null>(null); const [saved, setSaved] = useState(false); const [fs, setFs] = useState(false);
  const key = `bcc-saved-lectures:${me?.id}`;
  useEffect(() => { AsyncStorage.getItem(key).then(v => setSaved((JSON.parse(v || '[]') as string[]).includes(String(id)))).catch(() => {}); }, [key, id]);
  const toggleSave = useCallback(async () => { // device-local, same as the website (localStorage); optimistic because nothing server-side can fail
    const next = !saved; setSaved(next);
    try { const cur = JSON.parse((await AsyncStorage.getItem(key)) || '[]') as string[]; await AsyncStorage.setItem(key, JSON.stringify(next ? [...new Set([...cur, String(id)])] : cur.filter(x => x !== id))); }
    catch { setSaved(!next); toast('Could not save this lecture on this device.', 'err'); }
  }, [saved, key, id, toast]);
  const l = lec.data;
  if (lec.loading) return <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top }}><Skeleton h={220} r={0} /><View style={{ padding: 16, gap: 10 }}><Skeleton h={24} /><Skeleton h={30} w="60%" /></View></View>;
  if (lec.error) return <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top + 40 }}><ErrorBox message="Could not load this lecture. Check your connection." onRetry={lec.refresh} /></View>;
  if (!l || l.class_no !== me?.student?.class_no) return <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top + 60 }}><Empty icon="videocam-off-outline" title="This lecture is not available." action={{ label: 'Back to lectures', onPress: () => router.replace('/(student)/lectures' as any) }} /></View>;
  const info = classify(l); const status = l.live_status;
  const notStarted = status === 'cancelled' || status === 'scheduled';
  const typeTag = isRecorded(l) ? <Tag label="Recorded lecture" /> : status === 'live' ? <Tag tone="red" label="LIVE" /> : status === 'scheduled' ? <Tag label="Scheduled" /> : status === 'ended' ? <Tag tone="grey" label="Ended" /> : status === 'cancelled' ? <Tag tone="grey" label="Cancelled" /> : null;
  const stage = notStarted ? <Msg text={status === 'cancelled' ? 'This class was cancelled.' : 'This live class has not started yet.'} />
    : info.kind === 'youtube' ? <YouTubeStage id={info.id} onFullscreen={setFs} />
    : info.kind === 'none' || !hasContent(l) ? <Msg text="This lecture has no video attached." />
    : <OpenStage onOpen={() => router.push({ pathname: '/viewer', params: { item: JSON.stringify(l) } } as any)} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* fixed upper block */}
      <View style={{ backgroundColor: c.bg, zIndex: 2, elevation: 4 }}>
        <View style={{ height: fs ? 0 : ins.top, backgroundColor: '#000' }} />
        {stage}
        <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, gap: 10 }}>
          <T v="title" style={{ fontSize: 21, lineHeight: 28 }} accessibilityRole="header">{l.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, alignItems: 'flex-start' }}>{l.subject_name || subjName.data ? <Tag label={(l.subject_name || subjName.data) as string} /> : null}</View>
            <View style={{ flex: 1.2, alignItems: 'center' }}>{typeTag}</View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Pressable onPress={toggleSave} accessibilityRole="button" accessibilityState={{ selected: saved }} accessibilityLabel={saved ? 'Saved' : 'Save lecture'} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.yellow, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99 }}>
                <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={13} color={c.onYellow} /><T v="smallM" color={c.onYellow} style={{ fontFamily: 'Poppins_600SemiBold' }}>{saved ? 'Saved' : 'Save'}</T>
              </Pressable>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="calendar-outline" size={14} color={c.textMuted} /><T v="small" muted>{fmtIST(l.scheduled_at || l.created_at)}{l.teacher_name ? '' : ''}</T></View>
        </View>
      </View>
      {/* scrolling discussion, rendered beneath the fixed block */}
      <FlatList style={{ flex: 1 }} data={[0]} keyExtractor={() => 'd'} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} colors={[c.navDeep]} progressBackgroundColor={c.surface} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: NAV_SPACE + 20, paddingTop: 6 }}
        renderItem={() => (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Ionicons name="chatbubble-ellipses" size={22} color={c.text} /><T v="title" style={{ flex: 1 }}>Ask Your Doubt</T><Tag label={list ? String(list.length) : '—'} /></View>
            <T v="small" muted>Everyone in your class can see these comments. Teachers will reply to doubts.</T>
            <Composer lectureId={String(id)} replyTo={reply} onCancelReply={() => setReply(null)} onPosted={reload} />
            {error ? <Empty icon="cloud-offline-outline" title="Could not load comments" action={{ label: 'Try again', onPress: reload }} /> : !list ? <ThreadLoading /> : list.length ? <Thread list={list} onReply={x => setReply(x)} /> : <Empty icon="chatbubbles-outline" title="No comments yet" hint="Be the first to ask your doubt." />}
          </View>)} />
    </View>
  );
}
const Msg = ({ text }: { text: string }) => { const { c } = useTheme(); return <View style={{ aspectRatio: 16 / 9, width: '100%', backgroundColor: c.navDeep, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20 }}><Ionicons name="play-circle-outline" size={40} color={c.yellow} /><T v="bodyM" color="#fff" style={{ textAlign: 'center' }}>{text}</T></View>; };
const OpenStage = ({ onOpen }: { onOpen: () => void }) => { const { c } = useTheme(); return <View style={{ aspectRatio: 16 / 9, width: '100%', backgroundColor: c.navDeep, alignItems: 'center', justifyContent: 'center', gap: 10 }}><Ionicons name="film-outline" size={38} color={c.yellow} /><Btn small kind="yellow" label="Open lecture" onPress={onOpen} /></View>; };
