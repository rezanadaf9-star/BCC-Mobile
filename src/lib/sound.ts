// Result sound effects. Two supplied files start on the SAME tick when a result card appears:
//   popper.wav (0.9 s) + celebration.wav (3.6 s). Players are created in advance so decoding never staggers the start.
// The student can mute them (remembered on this phone), like the website's quiz-result mute.
import { useCallback, useEffect, useRef } from 'react';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bcc-result-sound';
export const soundEnabled = async () => { try { return (await AsyncStorage.getItem(KEY)) !== 'off'; } catch { return true; } };
export const setSoundEnabled = (on: boolean) => AsyncStorage.setItem(KEY, on ? 'on' : 'off').catch(() => {});

export function useResultSounds() {
  const pair = useRef<[AudioPlayer, AudioPlayer] | null>(null);
  useEffect(() => {
    try { pair.current = [createAudioPlayer(require('../../assets/sounds/popper.wav')), createAudioPlayer(require('../../assets/sounds/celebration.wav'))]; } catch { pair.current = null; }
    return () => { const p = pair.current; pair.current = null; p?.forEach(x => { try { x.remove(); } catch { /* already released */ } }); };
  }, []);
  /** Starts both sounds together. Returns false when muted or unavailable. */
  return useCallback(async () => {
    if (!(await soundEnabled())) return false;
    const p = pair.current; if (!p) return false;
    try { p.forEach(x => { x.seekTo(0).catch(() => {}); x.volume = 1; }); p[0].play(); p[1].play(); return true; } catch { return false; }
  }, []);
}
