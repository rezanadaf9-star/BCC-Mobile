import { GestureHandlerRootView } from 'react-native-gesture-handler'; // must load first
import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { SessionProvider } from '../src/core/session';
import { ThemeProvider, useTheme } from '../src/ui/theme-context';
import { ToastProvider } from '../src/ui/Toast';

function Shell() {
  const { dark, c } = useTheme();
  return (<><StatusBar style={dark ? 'light' : 'dark'} /><Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: c.bg } }} /></>);
}
export default function Root() {
  const [ok] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  if (!ok) return null; // the native splash (yellow + shield) stays visible until fonts are ready
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider><ToastProvider><SessionProvider><Shell /></SessionProvider></ToastProvider></ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
