// Two floating shortcuts (Learn / Connect) above the bottom nav. Each opens a small menu of PERMITTED destinations only.
import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme-context';
import { font } from '../core/theme';
import type { Dest } from '../features/registry';

export function LearnConnect({ learn, connect, onGo }: { learn: Dest[]; connect: Dest[]; onGo: (d: Dest) => void }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const [open, setOpen] = useState<null | 'learn' | 'connect'>(null);
  const bottom = Math.max(ins.bottom, 8) + 100;
  const pill = (k: 'learn' | 'connect', label: string, icon: React.ComponentProps<typeof Ionicons>['name'], n: number) => n ? (
    <Pressable key={k} onPress={() => setOpen(k)} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: k === 'learn' ? c.yellow : c.navDeep, elevation: 6, opacity: pressed ? 0.9 : 1, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } })}>
      <Ionicons name={icon} size={19} color={k === 'learn' ? c.onYellow : '#fff'} /><Text style={{ fontFamily: font.semi, fontSize: 14, color: k === 'learn' ? c.onYellow : '#fff' }}>{label}</Text>
    </Pressable>) : null;
  const list = open === 'learn' ? learn : connect;
  return (
    <>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 16, bottom, gap: 10, alignItems: 'flex-end' }}>
        {pill('connect', 'Connect', 'people', connect.length)}
        {pill('learn', 'Learn', 'school', learn.length)}
      </View>
      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <Pressable style={{ flex: 1, backgroundColor: c.scrim }} onPress={() => setOpen(null)} accessibilityLabel="Close menu">
          <View style={{ position: 'absolute', right: 16, bottom, width: 250, backgroundColor: c.surface, borderRadius: 22, padding: 8, elevation: 12 }}>
            <Text style={{ fontFamily: font.bold, fontSize: 11.5, letterSpacing: 1.2, color: c.textMuted, margin: 10 }}>{open === 'learn' ? 'LEARN' : 'CONNECT'}</Text>
            {list.map(d => (
              <Pressable key={d.id} onPress={() => { setOpen(null); onGo(d); }} android_ripple={{ color: c.surfaceAlt }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 10, borderRadius: 14 }}>
                <Ionicons name={d.icon} size={21} color={c.text} /><Text style={{ fontFamily: font.medium, fontSize: 15, color: c.text }}>{d.label}</Text>
              </Pressable>))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
