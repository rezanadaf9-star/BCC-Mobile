// Splash per splash_screen.mp4, with the requested changes:
//  - line under the title spans exactly the title width (B ... e)
//  - "ESTD 2009" centred under that line (replaces "Estd. 2009 • Learn • Grow • Build")
//  - smaller "Powered by Nadaf Creates" (splash only)
import React, { useEffect, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { font, SPLASH_YELLOW } from '../core/theme';

const NAVY = '#1C1565', SHIELD_W = 66, GAP = 14;
export function Splash({ onDone }: { onDone: () => void }) {
  const [tw, setTw] = useState(0); // measured title width
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  const shield = useSharedValue(0), reveal = useSharedValue(0), line = useSharedValue(0), estd = useSharedValue(0), credit = useSharedValue(0);
  useEffect(() => {
    if (!tw) return;
    shield.value = withDelay(500, withSequence(withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) })));
    credit.value = withDelay(500, withTiming(1, { duration: 400 }));
    reveal.value = withDelay(1500, withTiming(1, { duration: 650, easing: Easing.inOut(Easing.cubic) }));
    line.value = withDelay(2150, withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) }));
    estd.value = withDelay(2450, withTiming(1, { duration: 400 }));
    const t = setTimeout(() => doneRef.current(), 4300);
    return () => clearTimeout(t);
  }, [tw, shield, credit, reveal, line, estd]);
  const shieldS = useAnimatedStyle(() => ({ opacity: shield.value, transform: [{ scale: 0.8 + 0.2 * shield.value }] }));
  // the row keeps its content centred, so growing the text column slides the shield left automatically
  const col = useAnimatedStyle(() => ({ width: (tw + GAP) * reveal.value, opacity: reveal.value }));
  const lineS = useAnimatedStyle(() => ({ width: tw * line.value }));
  const estdS = useAnimatedStyle(() => ({ opacity: estd.value }));
  const creditS = useAnimatedStyle(() => ({ opacity: credit.value }));
  return (
    <View style={s.root}>
      <View style={s.row}>
        <Animated.View style={shieldS}><Image source={require('../../assets/images/splash-icon.png')} style={{ width: SHIELD_W, height: SHIELD_W * 1.143 }} resizeMode="contain" /></Animated.View>
        <Animated.View style={[{ overflow: 'hidden' }, col]}>
          <View style={{ width: tw + GAP, paddingLeft: GAP }}>
            <Text style={s.title} numberOfLines={1}>Brilliant Coaching Centre</Text>
            <Animated.View style={[s.line, lineS]} />
            <Animated.View style={[{ width: tw, alignItems: 'center' }, estdS]}><Text style={s.estd}>ESTD 2009</Text></Animated.View>
          </View>
        </Animated.View>
      </View>
      {/* hidden measurer so line == exact text width on every font scale */}
      <Text style={[s.title, s.measure]} onLayout={(e: LayoutChangeEvent) => setTw(Math.ceil(e.nativeEvent.layout.width))}>Brilliant Coaching Centre</Text>
      <Animated.View style={[s.credit, creditS]}>
        <Text style={s.by}>Powered by</Text><Text style={s.name}>Nadaf Creates</Text>
      </Animated.View>
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: SPLASH_YELLOW, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: font.bold, fontSize: 19, color: NAVY, letterSpacing: 0.2 },
  measure: { position: 'absolute', opacity: 0, left: 0, top: -100, fontFamily: font.bold, fontSize: 19 },
  line: { height: 2.5, borderRadius: 2, backgroundColor: NAVY, marginTop: 5 },
  estd: { fontFamily: font.semi, fontSize: 11.5, color: NAVY, letterSpacing: 2, marginTop: 5 },
  credit: { position: 'absolute', bottom: 40, alignItems: 'center' },
  by: { fontFamily: font.regular, fontSize: 9, color: 'rgba(28,21,101,0.6)', letterSpacing: 0.8 },
  name: { fontFamily: font.bold, fontSize: 12, color: NAVY },
});
