// BCC design-system primitives. One set of components for all three portals; colours come from tokens only.
import React, { useEffect } from 'react';
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle, Image, Easing, useAnimatedValue } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme-context';
import { font } from '../core/theme';
import { usePhoto } from '../data/photos';
import { initials } from '../lib/dates';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) => { const { c } = useTheme(); return <Ionicons name={name} size={size} color={color ?? c.text} />; };

const SIZES = { display: [26, 34, 'bold'], title: [20, 27, 'bold'], head: [17, 24, 'semi'], body: [14.5, 21, 'regular'], bodyM: [14.5, 21, 'medium'], small: [12.5, 18, 'regular'], smallM: [12.5, 18, 'medium'], cap: [11.5, 15, 'semi'] } as const;
export type Variant = keyof typeof SIZES;
export function T({ v = 'body', muted, color, style, children, ...rest }: TextProps & { v?: Variant; muted?: boolean; color?: string; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme(); const [fs, lh, w] = SIZES[v];
  return <Text {...rest} style={[{ fontFamily: font[w], fontSize: fs, lineHeight: lh, color: color ?? (muted ? c.textMuted : c.text) }, style]}>{children}</Text>;
}

export function Card({ children, style, onPress, flat }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; flat?: boolean }) {
  const { c, dark } = useTheme();
  const base: ViewStyle = { backgroundColor: c.surface, borderRadius: 20, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, ...(flat || dark ? {} : { shadowColor: '#1C1565', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }) };
  return onPress ? <Pressable onPress={onPress} android_ripple={{ color: c.surfaceAlt }} style={({ pressed }) => [base, pressed && { opacity: 0.92 }, style]} accessibilityRole="button">{children}</Pressable> : <View style={[base, style]}>{children}</View>;
}

export function Tag({ label, tone = 'yellow', style }: { label: string; tone?: 'yellow' | 'navy' | 'green' | 'red' | 'grey' | 'blue'; style?: StyleProp<ViewStyle> }) {
  const { c, dark } = useTheme();
  const map = { yellow: [c.yellow, c.onYellow], navy: [c.navDeep, '#fff'], green: [dark ? '#1F3B2B' : '#DDF3E6', dark ? '#7FD9A5' : '#17663A'], red: [dark ? '#47201C' : '#FDE2DF', dark ? '#FF9A90' : '#B42318'], grey: [c.surfaceAlt, c.textMuted], blue: [dark ? '#232B52' : '#E3E9FF', dark ? '#A9BAFF' : '#2A44B3'] } as const;
  const [bg, fg] = map[tone];
  return <View style={[{ backgroundColor: bg, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' }, style]}><Text style={{ color: fg, fontFamily: font.semi, fontSize: 12 }} numberOfLines={1}>{label}</Text></View>;
}

export function Btn({ label, onPress, kind = 'primary', icon, busy, disabled, small, style }: { label: string; onPress: () => void; kind?: 'primary' | 'yellow' | 'ghost' | 'danger'; icon?: IconName; busy?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.navDeep : kind === 'yellow' ? c.yellow : kind === 'danger' ? c.danger : 'transparent';
  const fg = kind === 'yellow' ? c.onYellow : kind === 'ghost' ? c.text : '#fff';
  const off = disabled || busy;
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={({ pressed }) => [{ minHeight: small ? 40 : 50, borderRadius: small ? 12 : 15, paddingHorizontal: small ? 14 : 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: off ? 0.55 : pressed ? 0.88 : 1, borderWidth: kind === 'ghost' ? 1.5 : 0, borderColor: c.border }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>{icon && <Ionicons name={icon} size={small ? 17 : 19} color={fg} />}<Text style={{ color: fg, fontFamily: font.semi, fontSize: small ? 13.5 : 15.5 }}>{label}</Text></>}
    </Pressable>
  );
}

export function Skeleton({ h = 16, w = '100%', r = 10, style }: { h?: number; w?: number | `${number}%`; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme(); const a = useAnimatedValue(0.45);
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(a, { toValue: 0.45, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true })])); l.start(); return () => l.stop(); }, [a]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: c.surfaceAlt, opacity: a }, style]} />;
}
export const SkeletonCard = ({ lines = 3 }: { lines?: number }) => <Card flat style={{ gap: 10 }}><Skeleton h={18} w="55%" />{Array.from({ length: lines }, (_, i) => <Skeleton key={i} h={12} w={i === lines - 1 ? '70%' : '100%'} />)}</Card>;
export const SkeletonList = ({ n = 3 }: { n?: number }) => <View style={{ gap: 12 }}>{Array.from({ length: n }, (_, i) => <SkeletonCard key={i} />)}</View>;

export function Empty({ icon = 'albums-outline', title, hint, action }: { icon?: IconName; title: string; hint?: string; action?: { label: string; onPress: () => void } }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24, gap: 6 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}><Ionicons name={icon} size={28} color={c.text} /></View>
      <T v="head" style={{ textAlign: 'center' }}>{title}</T>
      {hint ? <T v="small" muted style={{ textAlign: 'center' }}>{hint}</T> : null}
      {action ? <Btn small kind="primary" label={action.label} onPress={action.onPress} style={{ marginTop: 10 }} /> : null}
    </View>
  );
}
export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => <Empty icon="cloud-offline-outline" title="Could not load" hint={message} action={onRetry ? { label: 'Try again', onPress: onRetry } : undefined} />;

export function Avatar({ name, path, size = 44, uri }: { name?: string; path?: string | null; size?: number; uri?: string | null }) {
  const { c } = useTheme(); const photo = usePhoto(path); const src = uri ?? photo;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {src ? <Image source={{ uri: src }} style={{ width: size, height: size }} /> : <Text style={{ color: c.onYellow, fontFamily: font.bold, fontSize: size * 0.38 }}>{initials(name)}</Text>}
    </View>
  );
}

export const SectionTitle = ({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) => {
  const { c } = useTheme();
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}><T v="head">{title}</T>{action ? <Pressable onPress={action.onPress} hitSlop={10}><Text style={{ color: c.info, fontFamily: font.semi, fontSize: 13.5 }}>{action.label}</Text></Pressable> : null}</View>;
};

export function Segmented<K extends string>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: 16, padding: 4 }}>
      {items.map(i => { const on = i.key === value; return (
        <Pressable key={i.key} onPress={() => onChange(i.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.yellow : 'transparent' }}>
          <Text style={{ fontFamily: font.semi, fontSize: 13.5, color: on ? c.onYellow : c.textMuted }} numberOfLines={1}>{i.label}</Text>
        </Pressable>); })}
    </View>
  );
}

export function Chips<K extends string>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const { c } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
      {items.map(i => { const on = i.key === value; return (
        <Pressable key={i.key} onPress={() => onChange(i.key)} style={{ paddingHorizontal: 15, height: 38, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? c.navDeep : c.surface, borderWidth: 1, borderColor: on ? c.navDeep : c.border }}>
          <Text style={{ color: on ? '#fff' : c.text, fontFamily: font.medium, fontSize: 13.5 }}>{i.label}</Text>
        </Pressable>); })}
    </ScrollView>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <View style={{ gap: 6 }}><T v="smallM" muted>{label}</T>{children}{hint ? <T v="small" muted>{hint}</T> : null}</View>;
}

/** Page frame: safe-area header with back button, scrollable body with pull-to-refresh, bottom space for the floating nav. */
export function Page({ title, subtitle, back = true, right, children, onRefresh, refreshing, scroll = true, padBottom = 120, contentStyle, headerBg }: {
  title: string; subtitle?: string; back?: boolean; right?: React.ReactNode; children: React.ReactNode; onRefresh?: () => void; refreshing?: boolean; scroll?: boolean; padBottom?: number; contentStyle?: StyleProp<ViewStyle>; headerBg?: string;
}) {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: headerBg ?? c.bg }}>
        {back ? <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityLabel="Go back" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }}><Ionicons name="chevron-back" size={22} color={c.text} /></Pressable> : null}
        <View style={{ flex: 1 }}><T v="title" numberOfLines={1}>{title}</T>{subtitle ? <T v="small" muted numberOfLines={1}>{subtitle}</T> : null}</View>
        {right}
      </View>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ padding: 16, paddingTop: 4, paddingBottom: padBottom, gap: 14 }, contentStyle]}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} colors={[c.navDeep]} tintColor={c.navDeep} progressBackgroundColor={c.surface} /> : undefined}>
          {children}
        </ScrollView>
      ) : <View style={{ flex: 1 }}>{children}</View>}
    </View>
  );
}

export function Row({ icon, title, sub, right, onPress, tone }: { icon?: IconName; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; tone?: 'danger' }) {
  const { c } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 }}>
      {icon ? <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={20} color={tone === 'danger' ? c.danger : c.text} /></View> : null}
      <View style={{ flex: 1 }}><T v="bodyM" color={tone === 'danger' ? c.danger : undefined} numberOfLines={2}>{title}</T>{sub ? <T v="small" muted numberOfLines={2}>{sub}</T> : null}</View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={c.textMuted} /> : null)}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} android_ripple={{ color: c.surfaceAlt }} accessibilityRole="button">{body}</Pressable> : body;
}
export const Divider = () => { const { c } = useTheme(); return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />; };
