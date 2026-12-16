import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View, useAnimatedValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '../../src/data/hooks';
import { useSession } from '../../src/core/session';
import { canUse } from '../../src/core/features';
import { Btn, Card, Empty, ErrorBox, Page, SkeletonList, T } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { num } from '../../src/lib/dates';
import { setSoundEnabled, soundEnabled, useResultSounds } from '../../src/lib/sound';

export default function QuizResult() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>(); const router = useRouter(); const { c } = useTheme(); const { access } = useSession();
  const r = useQuery<any>(`quiz-result:${id}`, h => h.call('getAttemptResult', { quiz_id: id }));
  const a = r.data?.attempt; const play = useResultSounds(); const pop = useAnimatedValue(0); const [sound, setSound] = useState(true); const played = useRef(false);
  useEffect(() => { soundEnabled().then(setSound); }, []);
  // the result card pops in and BOTH sounds (popper + celebration) start at that same moment; only right after submitting, not on every revisit
  useEffect(() => { if (!a) return; Animated.spring(pop, { toValue: 1, friction: 6, tension: 110, useNativeDriver: true }).start(); if (fresh === '1' && !played.current) { played.current = true; play(); } }, [a, fresh, play, pop]); const ans = Object.fromEntries((r.data?.answers ?? []).map((x: any) => [x.question_id, x]));
  return (
    <Page title="Quiz result" onRefresh={r.refresh} refreshing={r.refreshing} padBottom={40}>
      {r.loading ? <SkeletonList n={3} /> : r.error || !a ? <ErrorBox message={r.error?.message || 'Result not available.'} onRetry={r.refresh} /> : (<>
        <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }], opacity: pop }}>
        <Card style={{ alignItems: 'center', gap: 6 }}>
          <Pressable onPress={() => { const n = !sound; setSound(n); setSoundEnabled(n); }} hitSlop={12} accessibilityRole="switch" accessibilityState={{ checked: sound }} accessibilityLabel="Result sound effects" style={{ position: 'absolute', right: 12, top: 12 }}><Ionicons name={sound ? 'volume-high' : 'volume-mute'} size={22} color={c.textMuted} /></Pressable>
          <T v="display" style={{ fontSize: 44, lineHeight: 52 }}>{a.score >= a.total_marks * 0.6 ? '🎉' : '📘'}</T>
          <T v="display">{num(a.score)} / {num(a.total_marks)}</T>
          <T v="small" muted>{a.correct_count} correct · {a.wrong_count} wrong · {a.unattempted_count} not attempted</T>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {canUse(access, 'quiz_leaderboard') ? <Btn small kind="yellow" icon="podium-outline" label="Leaderboard" onPress={() => router.push({ pathname: '/(student)/quiz-leaderboard', params: { quiz: String(a.quiz_id ?? id) } } as any)} /> : null}
            <Btn small kind="ghost" label="Back to quizzes" onPress={() => router.replace('/(student)/quizzes' as any)} />
          </View>
        </Card>
        </Animated.View>
        <Card style={{ gap: 14 }}>
          <T v="head">Answers and explanations</T>
          {r.data.review_available_at ? <T v="small" muted>Answer review opens when the quiz closes.</T> : (r.data.questions ?? []).map((q: any) => { const x = ans[q.id]; const ok = x?.status === 'correct'; return (
            <View key={q.id} style={{ gap: 6, paddingTop: 4 }}>
              <T v="bodyM">{q.position}. {q.question_text}</T>
              {x?.selected_option ? <T v="small" color={ok ? c.success : c.danger}>Your answer: {x.selected_option}. {q['option_' + String(x.selected_option).toLowerCase()]} {ok ? '✓' : '✕'}</T> : <T v="small" muted>Not attempted</T>}
              {!ok && q.correct_option ? <T v="small" color={c.success}>Correct answer: {q.correct_option}. {q['option_' + String(q.correct_option).toLowerCase()]}</T> : null}
              {q.explanation ? <T v="small" muted>{q.explanation}</T> : null}
            </View>); })}
        </Card>
      </>)}
      {!r.loading && !r.error && !a ? <Empty title="Result not available" /> : null}
    </Page>
  );
}
