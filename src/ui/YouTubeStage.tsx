// The lecture video stage: true 16:9, full width, no margins. Poster + big yellow play button, then the in-app YouTube player.
// YouTube's own controls (play, seek, speed, captions, fullscreen) are used. Every navigation that would leave the embed is BLOCKED,
// so tapping the YouTube logo / "Watch on YouTube" does nothing and never opens YouTube.
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View, useWindowDimensions } from 'react-native';
import YoutubeIframe from 'react-native-youtube-iframe';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './theme-context';
import { T } from './kit';

const ALLOWED = [/^about:/, /^data:/, /^https:\/\/www\.youtube\.com\/(embed\/|iframe_api|s\/)/, /^https:\/\/www\.youtube-nocookie\.com\/embed\//, /^https:\/\/(s|i)\.ytimg\.com\//];
export function YouTubeStage({ id, autoplay = false, onFullscreen, width: w }: { id: string; autoplay?: boolean; onFullscreen?: (on: boolean) => void; width?: number }) {
  const { c } = useTheme(); const win = useWindowDimensions(); const width = w ?? win.width; const h = Math.round((width * 9) / 16);
  const [started, setStarted] = useState(autoplay); const [thumb, setThumb] = useState(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
  const [ready, setReady] = useState(false); const [failed, setFailed] = useState(false);
  const fs = useCallback((on: boolean) => { onFullscreen?.(on); (on ? ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE) : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)).catch(() => {}); }, [onFullscreen]);
  if (failed) return <View style={{ width, height: h, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }}><Ionicons name="alert-circle-outline" size={34} color="#fff" /><T v="small" color="#fff" style={{ textAlign: 'center' }}>This video can’t be played inside the app right now. Please try again later.</T></View>;
  if (!started) return (
    <Pressable onPress={() => setStarted(true)} accessibilityRole="button" accessibilityLabel="Play lecture" style={{ width, height: h, backgroundColor: '#000' }}>
      <Image source={{ uri: thumb }} style={{ width, height: h }} resizeMode="cover" onLoad={e => { if ((e.nativeEvent as any).source?.width <= 120) setThumb(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`); }} onError={() => setThumb(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center', elevation: 8 }}><Ionicons name="play" size={32} color="#1C1565" style={{ marginLeft: 4 }} /></View>
      </View>
    </Pressable>);
  return (
    <View style={{ width, height: h, backgroundColor: '#000' }}>
      <YoutubeIframe height={h} width={width} videoId={id} play={started} forceAndroidAutoplay
        initialPlayerParams={{ controls: true, rel: false, modestbranding: true, preventFullScreen: false, iv_load_policy: 3 }}
        onReady={() => setReady(true)} onError={() => setFailed(true)} onFullScreenChange={fs}
        webViewProps={{ allowsFullscreenVideo: true, setSupportMultipleWindows: false, javaScriptCanOpenWindowsAutomatically: false, onShouldStartLoadWithRequest: (r: { url: string }) => ALLOWED.some(rx => rx.test(r.url)) }} />
      {!ready ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#fff" /></View> : null}
    </View>
  );
}
