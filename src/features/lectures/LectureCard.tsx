import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Tag, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme-context';
import { fmtIST } from '../../lib/dates';
import { isRecorded, type Lecture } from '../../data/student';
import type { Row } from '../../data/db';

export function LectureCard({ l, subject }: { l: Row<Lecture>; subject?: string }) {
  const { c } = useTheme(); const router = useRouter();
  const tag = l.live_status === 'live' ? <Tag tone="red" label="LIVE" /> : l.live_status === 'scheduled' ? <Tag label="Scheduled" /> : l.live_status === 'cancelled' ? <Tag tone="grey" label="Cancelled" /> : isRecorded(l) ? <Tag tone="grey" label="Recorded" /> : l.live_status === 'ended' ? <Tag tone="grey" label="Ended" /> : null;
  return (
    <Pressable onPress={() => router.push(`/(student)/lectures/${l.id}` as any)} accessibilityRole="button" accessibilityLabel={`${l.title}. ${subject ?? ''}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderRadius: 18, padding: 12, borderWidth: 0.5, borderColor: c.border, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.navDeep, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={22} color={c.yellow} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="bodyM" numberOfLines={2}>{l.title}</T>
        <T v="small" muted numberOfLines={1}>{[subject || l.subject_name, fmtIST(l.scheduled_at || l.created_at)].filter(Boolean).join(' · ')}</T>
      </View>
      {tag}
    </Pressable>
  );
}
