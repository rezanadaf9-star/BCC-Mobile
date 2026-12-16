import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palette, type Colors } from '../core/theme';

export type ThemeMode = 'system' | 'light' | 'dark';
const KEY = 'bcc.theme.v1';
interface Ctx { c: Colors; dark: boolean; mode: ThemeMode; setMode: (m: ThemeMode) => void }
const C = createContext<Ctx>({ c: palette.light, dark: false, mode: 'system', setMode: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => { if (v === 'light' || v === 'dark' || v === 'system') setModeState(v); }).catch(() => {}); }, []);
  const setMode = useCallback((m: ThemeMode) => { setModeState(m); AsyncStorage.setItem(KEY, m).catch(() => {}); }, []);
  const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
  const value = useMemo(() => ({ c: dark ? palette.dark : palette.light, dark, mode, setMode }), [dark, mode, setMode]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useTheme = () => useContext(C);
