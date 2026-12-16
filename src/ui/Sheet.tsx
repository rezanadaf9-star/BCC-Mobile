import React, { useEffect } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, useWindowDimensions, useAnimatedValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme-context';
import { T } from './kit';

/** Bottom sheet. Android Back closes it; tapping the scrim closes it. */
export function Sheet({ open, onClose, title, children, maxH = 0.85 }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; maxH?: number }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const { height } = useWindowDimensions();
  const y = useAnimatedValue(height); const fade = useAnimatedValue(0);
  useEffect(() => { Animated.parallel([Animated.timing(y, { toValue: open ? 0 : height, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }), Animated.timing(fade, { toValue: open ? 1 : 0, duration: 220, useNativeDriver: true })]).start(); }, [open, height, y, fade]);
  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.scrim, opacity: fade }}><Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" /></Animated.View>
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: height * maxH, backgroundColor: c.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, transform: [{ translateY: y }], paddingBottom: ins.bottom + 12 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 42, height: 5, borderRadius: 3, backgroundColor: c.border }} /></View>
          {title ? <T v="title" style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 }}>{title}</T> : null}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 12 }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
