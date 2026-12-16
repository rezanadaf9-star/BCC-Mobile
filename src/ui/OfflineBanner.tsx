import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font } from '../core/theme';
export function OfflineBanner() {
  const [off, setOff] = useState(false); const ins = useSafeAreaInsets();
  useEffect(() => NetInfo.addEventListener(s => setOff(s.isConnected === false || s.isInternetReachable === false)), []);
  if (!off) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: ins.top + 2, paddingBottom: 6, backgroundColor: '#B42318', alignItems: 'center', zIndex: 50 }}><Text style={{ color: '#fff', fontFamily: font.medium, fontSize: 12.5 }}>You are offline. Showing saved data where available.</Text></View>;
}
