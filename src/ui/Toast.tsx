import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Text, View, useAnimatedValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme-context';
import { font } from '../core/theme';

type Tone = 'ok' | 'err' | 'info';
const Ctx = createContext<(msg: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ t: string; tone: Tone } | null>(null);
  const a = useAnimatedValue(0); const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((t: string, tone: Tone = 'info') => {
    setMsg({ t, tone }); clearTimeout(timer.current);
    Animated.timing(a, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setMsg(null)), 2800);
  }, [a]);
  const bg = msg?.tone === 'err' ? c.danger : msg?.tone === 'ok' ? c.success : c.navDeep;
  return (
    <Ctx.Provider value={show}>
      {children}
      {msg ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: ins.top + 10, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) }] }}>
        <View style={{ backgroundColor: bg, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, elevation: 8 }}><Text style={{ color: '#fff', fontFamily: font.medium, fontSize: 14 }}>{msg.t}</Text></View>
      </Animated.View> : null}
    </Ctx.Provider>
  );
}
