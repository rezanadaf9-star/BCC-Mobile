// "Your result is out!" popup (website: js/shared/result-popup.js). One celebration per declared exam per student:
// the server remembers it (pendingResultPopup -> ackResultPopup). Both result sounds start together when the card appears.
import React, { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, View, useAnimatedValue } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '../core/session';
import { Btn, T } from '../ui/kit';
import { useTheme } from '../ui/theme-context';
import { useResultSounds } from '../lib/sound';

export function ResultPopup() {
  const { h, me, access } = useSession(); const { c } = useTheme(); const router = useRouter();
  const [exam, setExam] = useState<{ id: string; exam_name: string } | null>(null); const pop = useAnimatedValue(0); const play = useResultSounds();
  useEffect(() => { let on = true; if (!h || me?.role !== 'student' || !access.enabled.has('marks')) return; h.call<any>('pendingResultPopup', {}).then(r => { if (on && r?.exam?.id) setExam(r.exam); }).catch(() => {}); return () => { on = false; }; }, [h, me, access]);
  useEffect(() => { if (!exam) return; Animated.spring(pop, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }).start(); play(); }, [exam, pop, play]); // card pops and both sounds start at the same moment
  if (!exam) return null;
  const ack = () => h!.call('ackResultPopup', { exam_id: exam.id }).catch(() => {});
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => { ack(); setExam(null); }} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Animated.View style={{ width: '100%', maxWidth: 360, backgroundColor: c.surface, borderRadius: 28, padding: 24, alignItems: 'center', gap: 8, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }], opacity: pop }}>
          <T v="display" style={{ fontSize: 54, lineHeight: 64 }}>🎉</T>
          <T v="title" style={{ textAlign: 'center' }}>Your result is out!</T>
          <T v="body" muted style={{ textAlign: 'center', marginBottom: 10 }}>{exam.exam_name}</T>
          <Btn kind="yellow" label="View My Result" style={{ alignSelf: 'stretch' }} onPress={() => { ack(); setExam(null); router.push('/(student)/marks' as any); }} />
          <Pressable onPress={() => { ack(); setExam(null); }} hitSlop={10} style={{ padding: 10 }} accessibilityRole="button"><T v="bodyM" muted>Maybe Later</T></Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}
