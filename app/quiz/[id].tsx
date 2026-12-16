// Quiz attempt. Landscape, keep-awake, server-timed. Rules are the website's: expiry from the server (expires_at), answers saved on the
// device by session_id, leaving the app for more than 20 s auto-submits ("tab-switch-phone"), score is computed ONLY by the server.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Image, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../src/core/session';
import { QUIZ_BACKGROUND_GRACE_MS } from '../../src/core/features';
import { Btn, Empty, Skeleton, T } from '../../src/ui/kit';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import { font, palette } from '../../src/core/theme';
import { num } from '../../src/lib/dates';

type Q = Record<string, any>;
const LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;
const mmss = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export default function QuizAttempt() {
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const { h } = useSession(); const c = palette.light; const ins = useSafeAreaInsets(); const [full, setFull] = useState(false); // the player is always light, like the website
  const toggleFull = useCallback(() => { const n = !full; setFull(n); NavigationBar.setVisibilityAsync(n ? 'hidden' : 'visible').catch(() => {}); }, [full]);
  useEffect(() => () => { NavigationBar.setVisibilityAsync('visible').catch(() => {}); }, []);
  const { width } = useWindowDimensions(); useKeepAwake();
  const [phase, setPhase] = useState<'loading' | 'run' | 'error' | 'sending'>('loading'); const [errMsg, setErrMsg] = useState('');
  const [sess, setSess] = useState<any>(null); const [cur, setCur] = useState(0); const [ans, setAns] = useState<Record<string, string>>({}); const [vis, setVis] = useState<number[]>([0]);
  const [lang, setLang] = useState<'en' | 'hi'>('en'); const [now, setNow] = useState(() => Date.now());
  const done = useRef(false); const hiddenAt = useRef<number | null>(null); const hiddenMs = useRef(0); const hiddenCount = useRef(0); const asking = useRef(false);
  const store = sess ? `bcc-quiz:${sess.session_id}` : '';

  // landscape for the whole attempt; always restore portrait on the way out
  useEffect(() => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {}); return () => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); }; }, []);
  useEffect(() => { (async () => {
    if (!h) return;
    try {
      const s = await h.call<any>('startQuiz', { quiz_id: id });
      setSess(s); if (s.quiz?.language_mode === 'hi') setLang('hi');
      try { const saved = JSON.parse((await AsyncStorage.getItem(`bcc-quiz:${s.session_id}`)) || 'null'); if (saved) { setAns(saved.ans || {}); setVis(saved.vis || [0]); setCur(saved.cur || 0); } } catch { /* fresh attempt */ }
      setPhase('run');
    } catch (e: any) { setErrMsg(e.message || 'Could not start the quiz.'); setPhase('error'); }
  })(); }, [h, id]);
  useEffect(() => { if (store && phase === 'run') AsyncStorage.setItem(store, JSON.stringify({ ans, vis, cur })).catch(() => {}); }, [ans, vis, cur, store, phase]);

  const Qs: Q[] = useMemo(() => (sess?.questions ?? []).slice().sort((a: Q, b: Q) => (a.position ?? 0) - (b.position ?? 0)), [sess]);
  const left = sess ? Date.parse(sess.expires_at) - now : 0;

  const submit = useCallback(async (reason: string) => {
    if (done.current || !h || !sess) return; done.current = true; setPhase('sending');
    const away = hiddenAt.current ? Date.now() - hiddenAt.current : 0;
    try {
      await h.call('submitQuiz', { quiz_id: id, session_id: sess.session_id, answers: ans, submission_reason: reason, hidden_ms: hiddenMs.current + away, hidden_count: hiddenCount.current });
      AsyncStorage.removeItem(store).catch(() => {});
      router.replace({ pathname: '/quiz-result/[id]', params: { id: String(id), fresh: '1' } } as any);
    } catch (e: any) { done.current = false; setPhase('run'); Alert.alert('Could not submit', (e.message || 'Please try again.') + '\n\nYour answers are saved on this phone.', [{ text: 'OK' }]); }
  }, [h, sess, id, ans, store, router]);
  const submitRef = useRef(submit);
  useEffect(() => { submitRef.current = submit; });

  useEffect(() => { if (phase !== 'run') return; const t = setInterval(() => { const n = Date.now(); setNow(n); if (sess && Date.parse(sess.expires_at) - n <= 0) submitRef.current('time-up'); }, 500); return () => clearInterval(t); }, [phase, sess]);
  useEffect(() => { // leaving the app for more than 20 s auto-submits; shorter trips are only recorded
    const s = AppState.addEventListener('change', st => {
      if (done.current || asking.current) return;
      if (st !== 'active') { hiddenAt.current = Date.now(); return; }
      if (hiddenAt.current) { const away = Date.now() - hiddenAt.current; hiddenAt.current = null; hiddenMs.current += away; hiddenCount.current += 1; if (away > QUIZ_BACKGROUND_GRACE_MS) submitRef.current('tab-switch-phone'); }
    }); return () => s.remove();
  }, []);
  const askSubmit = useCallback(() => {
    if (done.current) return; asking.current = true; const unans = Qs.length - Object.keys(ans).length;
    Alert.alert('Submit quiz?', unans ? `${unans} question${unans > 1 ? 's are' : ' is'} not attempted. Submit the quiz now?` : 'Submit the quiz now?', [
      { text: 'Keep attempting', style: 'cancel', onPress: () => { asking.current = false; } }, { text: 'Submit', onPress: () => { asking.current = false; submit('manual'); } }], { cancelable: false });
  }, [Qs.length, ans, submit]);
  useEffect(() => { const b = BackHandler.addEventListener('hardwareBackPress', () => { if (phase === 'run') askSubmit(); else if (phase === 'error') router.back(); return true; }); return () => b.remove(); }, [phase, askSubmit, router]);

  if (phase === 'loading') return <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, gap: 12 }}><Skeleton h={50} /><Skeleton h={140} /><Skeleton h={52} /></View>;
  if (phase === 'error') return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}><Empty icon="alert-circle-outline" title="Could not start this quiz" hint={errMsg} action={{ label: 'Back to quizzes', onPress: () => router.back() }} /></View>;
  const q = Qs[cur]; const quiz = sess.quiz ?? {};
  const txt = (base: string) => (lang === 'hi' && q[base + '_hi'] ? q[base + '_hi'] : q[base]) as string;
  const opts = LETTERS.filter(k => q['option_' + k]);
  const go = (n: number) => { const x = Math.max(0, Math.min(Qs.length - 1, n)); setCur(x); setVis(v => (v.includes(x) ? v : [...v, x])); };
  const sidePad = { paddingLeft: Math.max(ins.left, 12), paddingRight: Math.max(ins.right, 12) };
  const rightW = Math.min(300, Math.max(230, width * 0.28));
  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <StatusBar hidden />
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, backgroundColor: c.surface, borderBottomWidth: 0.5, borderBottomColor: c.border }, sidePad]}>
        <Image source={require('../../assets/images/logo.png')} style={{ width: 34, height: 35 }} resizeMode="contain" />
        <View style={{ flex: 1 }}><T v="cap" muted style={{ letterSpacing: 1.6 }}>BRILLIANT COACHING CENTRE</T><T v="head" numberOfLines={1} style={{ fontSize: 15.5 }}>{quiz.title}</T></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: 14, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, paddingVertical: 4 }}><Ionicons name="time-outline" size={22} color={left < 60000 ? c.danger : c.text} /><View><T v="head" color={left < 60000 ? c.danger : c.text} style={{ fontVariant: ['tabular-nums'], lineHeight: 20 }}>{mmss(left)}</T><T v="cap" muted style={{ fontSize: 9.5 }}>TIME</T></View></View>
        <View style={{ borderRadius: 14, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'baseline', gap: 5 }}><T v="head">{Qs.length}</T><T v="cap" muted style={{ letterSpacing: 1 }}>QUESTIONS</T></View>
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: c.yellowSoft }}>
          <ScrollView contentContainerStyle={[{ paddingVertical: 10, gap: 10 }, sidePad]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <T v="title" style={{ fontSize: 18 }}>Question {cur + 1}</T>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {quiz.language_mode === 'both' ? <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 3 }}>{(['en', 'hi'] as const).map(l => <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" accessibilityState={{ selected: lang === l }} style={{ paddingHorizontal: 14, height: 34, borderRadius: 9, justifyContent: 'center', backgroundColor: lang === l ? c.navDeep : 'transparent' }}><T v="bodyM" color={lang === l ? '#fff' : c.textMuted}>{l === 'en' ? 'English' : 'हिंदी'}</T></Pressable>)}</View> : null}
                <View style={{ flexDirection: 'row', gap: 8, backgroundColor: c.surface, borderRadius: 12, paddingHorizontal: 12, height: 40, alignItems: 'center' }}><T v="bodyM" color={c.success}>+{num(quiz.correct_marks ?? 1)}</T><T v="small" muted>|</T><T v="bodyM" color={c.danger}>− {num(quiz.wrong_marks ?? 0)}</T></View>
              </View>
            </View>
            <View style={{ backgroundColor: c.surface, borderRadius: 22, padding: 14, gap: 8 }}>
              <T v="head" style={{ fontSize: 16.5, lineHeight: 24 }} selectable>{txt('question_text')}</T>
              {opts.map(k => { const L = k.toUpperCase(); const on = ans[q.id] === L; return (
                <Pressable key={k} onPress={() => setAns(a => ({ ...a, [q.id]: L }))} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`Option ${L}. ${txt('option_' + k)}`}
                  style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 28, borderWidth: on ? 2 : 1.5, borderColor: on ? c.navDeep : c.border, backgroundColor: on ? '#E6E3F7' : c.surface, opacity: pressed ? 0.9 : 1 })}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.navDeep : c.surfaceAlt }}><T v="bodyM" color={on ? '#fff' : c.navDeep === '#1C1565' ? '#1C1565' : c.text} style={{ fontFamily: font.bold }}>{L}</T></View>
                  <T v="body" style={{ flex: 1, color: on ? '#1C1565' : c.text }}>{txt('option_' + k)}</T>
                </Pressable>); })}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 4 }}>
              <Btn kind="ghost" icon="arrow-back" label="Previous" disabled={cur === 0} onPress={() => go(cur - 1)} style={{ backgroundColor: c.surface, minWidth: 130 }} />
              <Btn icon="arrow-forward" label="Next" disabled={cur === Qs.length - 1} onPress={() => go(cur + 1)} style={{ minWidth: 130 }} />
            </View>
          </ScrollView>
        </View>
        <View style={{ width: rightW, backgroundColor: c.surface, paddingTop: 10, paddingRight: Math.max(ins.right, 12), paddingLeft: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><T v="title" style={{ fontSize: 19 }}>Questions</T><T v="smallM" muted>{Object.keys(ans).length} / {Qs.length}</T></View>
          <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 10 }} style={{ flexGrow: 0, maxHeight: '58%' }}>
            {Qs.map((x, i) => { const answered = !!ans[x.id], isCur = i === cur; return (
              <Pressable key={x.id} onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={`Question ${i + 1}${answered ? ', answered' : ''}`} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: isCur ? c.yellow : answered ? '#7CC48A' : c.surfaceAlt, borderWidth: isCur ? 3 : 0, borderColor: '#E3DFF5' }}>
                <T v="bodyM" color={answered && !isCur ? '#0B3D1E' : c.navDeep === '#1C1565' ? '#1C1565' : c.text} style={{ fontFamily: font.bold }}>{i + 1}</T></Pressable>); })}
          </ScrollView>
          <Btn label="Submit Quiz" onPress={askSubmit} busy={phase === 'sending'} style={{ marginTop: 4 }} />
          <Pressable onPress={toggleFull} accessibilityRole="button" accessibilityLabel={full ? 'Exit full screen' : 'Full screen'} style={{ position: 'absolute', right: Math.max(ins.right, 12), bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 }}><Ionicons name={full ? 'contract-outline' : 'expand-outline'} size={18} color={c.navDeep} /><T v="smallM" color={c.navDeep}>{full ? 'Exit full screen' : 'Full Screen'}</T></Pressable>
        </View>
      </View>
    </View>
  );
}
