// Floating bottom navigation per the supplied reference video: the bar has a curved notch that slides under the active item and an
// active "bubble" that pops up out of the notch with a spring bounce. Drawn with one animated SVG path (no images, no extra libs).
import React, { useEffect, useMemo } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme-context';
import { font } from '../core/theme';
import type { IconName } from './kit';

export interface NavItem { key: string; label: string; icon: IconName; iconOn: IconName; badge?: number }
const AP = Animated.createAnimatedComponent(Path);
const BAR_H = 64, TOP = 28, NOTCH_HALF = 46, DEPTH = 34, R = 26, BUBBLE = 54;
export const NAV_SPACE = 118;

function barPath(w: number, cx: number) {
  'worklet';
  const x = Math.max(R + NOTCH_HALF, Math.min(w - R - NOTCH_HALF, cx));
  const y = TOP, b = TOP + BAR_H;
  return `M ${R} ${y} H ${x - NOTCH_HALF} C ${x - NOTCH_HALF * 0.5} ${y} ${x - NOTCH_HALF * 0.6} ${y + DEPTH} ${x} ${y + DEPTH} C ${x + NOTCH_HALF * 0.6} ${y + DEPTH} ${x + NOTCH_HALF * 0.5} ${y} ${x + NOTCH_HALF} ${y} H ${w - R} Q ${w} ${y} ${w} ${y + R} V ${b - R} Q ${w} ${b} ${w - R} ${b} H ${R} Q 0 ${b} 0 ${b - R} V ${y + R} Q 0 ${y} ${R} ${y} Z`;
}

export function BubbleNav({ items, active, onPress }: { items: NavItem[]; active: string; onPress: (key: string) => void }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const { width: sw } = useWindowDimensions();
  const w = sw - 24; const slot = w / items.length;
  const idx = Math.max(0, items.findIndex(i => i.key === active));
  const cx = useSharedValue(slot * (idx + 0.5)); const pop = useSharedValue(1);
  const first = React.useRef(true);
  useEffect(() => {
    const target = slot * (idx + 0.5);
    if (first.current) { cx.value = target; first.current = false; return; }
    cx.value = withSpring(target, { damping: 15, stiffness: 150, mass: 0.9 });
    pop.value = withSequence(withTiming(0.55, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 210 }));
  }, [idx, slot, cx, pop]);
  const pathProps = useAnimatedProps(() => ({ d: barPath(w, cx.value) }));
  const shadowProps = useAnimatedProps(() => ({ d: barPath(w, cx.value) }));
  const bubbleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: cx.value - BUBBLE / 2 }, { scale: pop.value }] }));
  const on = items[idx];
  const label = useMemo(() => ({ fontFamily: font.semi, fontSize: 10.5 }), []);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: Math.max(ins.bottom, 8) + 2, height: TOP + BAR_H }}>
      <Svg width={w} height={TOP + BAR_H + 6} style={{ position: 'absolute', top: 0, left: 0 }}>
        <AP animatedProps={shadowProps} fill="#000" opacity={0.16} transform="translate(0 5)" />
        <AP animatedProps={pathProps} fill={c.navDeep} />
      </Svg>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: TOP - BUBBLE / 2 + 6, width: BUBBLE, height: BUBBLE, borderRadius: BUBBLE / 2, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: c.bg, elevation: 6 }, bubbleStyle]}>
        <Ionicons name={on.iconOn} size={24} color={c.onYellow} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: TOP + BAR_H, flexDirection: 'row' }}>
        {items.map(it => {
          const sel = it.key === active;
          return (
            <Pressable key={it.key} onPress={() => { if (!sel) Haptics.selectionAsync().catch(() => {}); onPress(it.key); }} accessibilityRole="tab" accessibilityLabel={it.label} accessibilityState={{ selected: sel }}
              style={{ width: slot, height: TOP + BAR_H, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 }}>
              {!sel ? <View><Ionicons name={it.icon} size={23} color={c.navIcon} />{it.badge ? <View style={{ position: 'absolute', top: -3, right: -7, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}><Text style={{ color: c.onYellow, fontFamily: font.bold, fontSize: 10 }}>{it.badge > 9 ? '9+' : it.badge}</Text></View> : null}</View> : <View style={{ height: 23 }} />}
              <Text numberOfLines={1} style={[label, { marginTop: 3, color: sel ? c.yellow : c.navIcon }]}>{it.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
