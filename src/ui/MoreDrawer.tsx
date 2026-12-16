import React, { useEffect } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, Text, View, useWindowDimensions, useAnimatedValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme-context';
import { T, Avatar } from './kit';
import { font } from '../core/theme';
import { classLabel } from '../core/classes';
import type { Dest } from '../features/registry';
import type { Profile } from '../types/models';

const TITLES: Record<Dest['group'], string> = { learn: 'Learn', academic: 'Academic', centre: 'Centre', connect: 'Connect', account: 'Account' };
export function MoreDrawer({ open, onClose, groups, me, onGo }: { open: boolean; onClose: () => void; groups: { group: Dest['group']; items: Dest[] }[]; me: Profile; onGo: (d: Dest) => void }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const { width } = useWindowDimensions();
  const pw = Math.min(width * 0.86, 340); const x = useAnimatedValue(pw); const fade = useAnimatedValue(0);
  useEffect(() => { Animated.parallel([Animated.timing(x, { toValue: open ? 0 : pw, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }), Animated.timing(fade, { toValue: open ? 1 : 0, duration: 220, useNativeDriver: true })]).start(); }, [open, pw, x, fade]);
  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1 }}>
        <Animated.View style={{ ...({ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const), backgroundColor: c.scrim, opacity: fade }}><Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close menu" /></Animated.View>
        <Animated.View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: pw, backgroundColor: c.bg, transform: [{ translateX: x }], borderTopLeftRadius: 28, borderBottomLeftRadius: 28, paddingTop: ins.top + 14, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: 18, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={me.full_name} path={me.photo_path} size={48} />
            <View style={{ flex: 1 }}><T v="head" numberOfLines={1}>{me.full_name}</T><T v="small" muted>{me.student ? `${classLabel(me.student.class_no)}${me.student.roll_number ? ' · Roll ' + me.student.roll_number : ''}` : me.role}</T></View>
            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close"><Ionicons name="close" size={26} color={c.text} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: ins.bottom + 28 }}>
            {groups.map(g => (
              <View key={g.group} style={{ marginBottom: 14 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 11.5, letterSpacing: 1.2, color: c.textMuted, marginLeft: 8, marginBottom: 6 }}>{TITLES[g.group].toUpperCase()}</Text>
                <View style={{ backgroundColor: c.surface, borderRadius: 18, overflow: 'hidden' }}>
                  {g.items.map((d, i) => (
                    <Pressable key={d.id} onPress={() => onGo(d)} android_ripple={{ color: c.surfaceAlt }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, borderTopWidth: i ? 0.5 : 0, borderTopColor: c.border }}>
                      <Ionicons name={d.icon} size={21} color={c.text} /><Text style={{ flex: 1, fontFamily: font.medium, fontSize: 15, color: c.text }}>{d.label}</Text><Ionicons name="chevron-forward" size={16} color={c.textMuted} />
                    </Pressable>))}
                </View>
              </View>))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}
