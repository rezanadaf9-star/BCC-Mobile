// Shared material viewer (lectures, notes, homework, answer sheets, resources). One screen decides by the same rules as the website.
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Linking, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams } from 'expo-router';
import { useSession } from '../src/core/session';
import { classify, isImage, parseHttps, type MaterialLike } from '../src/lib/materials';
import { download, openLocal, shareLocal } from '../src/lib/files';
import { YouTubeStage } from '../src/ui/YouTubeStage';
import { Page, T, Btn, Empty, Card } from '../src/ui/kit';
import { useTheme } from '../src/ui/theme-context';
import { useToast } from '../src/ui/Toast';

export default function Viewer() {
  const { item: raw, bucket } = useLocalSearchParams<{ item: string; bucket?: string }>();
  const { h } = useSession(); const { c } = useTheme(); const toast = useToast();
  const item = useMemo<MaterialLike>(() => { try { return JSON.parse(String(raw)); } catch { return {}; } }, [raw]);
  const info = useMemo(() => classify(item), [item]);
  const [local, setLocal] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [pct, setPct] = useState(0); const [err, setErr] = useState('');
  const fetchFile = async () => {
    if (info.kind !== 'file' || !h) return null;
    setBusy(true); setErr('');
    try { const u = await download(h, info.path, bucket || 'bcc-content', info.name, setPct); setLocal(u); return u; }
    catch (e: any) { setErr(e.message); return null; } finally { setBusy(false); }
  };
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- images download once on open
  useEffect(() => { if (info.kind === 'file' && isImage(info.ext)) fetchFile(); }, []);
  const title = item.title || 'Material';
  const open = async () => { if (info.kind !== 'file') return; const u = local || (await fetchFile()); if (u) openLocal(u, info.ext).catch((e: any) => toast(e.message, 'err')); };
  const embedHost = info.kind === 'embed' ? parseHttps(info.url)?.host : '';
  return (
    <Page title={title} scroll={false} padBottom={24}>
      {info.kind === 'youtube' ? <View style={{ marginHorizontal: -0 }}><YouTubeStage id={info.id} autoplay /></View>
        : info.kind === 'embed' ? (
          <View style={{ flex: 1, backgroundColor: c.surface }}>
            <WebView source={{ uri: info.url }} startInLoadingState setSupportMultipleWindows={false} javaScriptCanOpenWindowsAutomatically={false} allowsFullscreenVideo
              renderLoading={() => <ActivityIndicator style={{ position: 'absolute', top: '45%', alignSelf: 'center' }} color={c.navDeep} />}
              onShouldStartLoadWithRequest={r => { const p = parseHttps(r.url); return r.url.startsWith('about:') || (!!p && (p.host === embedHost || /(^|\.)(google|gstatic|googleusercontent|live|microsoft|office|sharepoint)\.com$/.test(p.host))); }} />
          </View>)
        : info.kind === 'external' ? (
          <Card style={{ gap: 12 }}><T v="head">{title}</T><T v="small" muted>{info.note}</T><Btn kind="yellow" icon="open-outline" label="Open link" onPress={() => Linking.openURL(info.url).catch(() => toast('Could not open the link.', 'err'))} /></Card>)
        : info.kind === 'file' ? (
          <View style={{ flex: 1, padding: 16, gap: 14 }}>
            {isImage(info.ext) && local ? <Image source={{ uri: local }} style={{ flex: 1, borderRadius: 16, backgroundColor: c.surfaceAlt }} resizeMode="contain" /> : null}
            {busy ? <View style={{ alignItems: 'center', gap: 8, padding: 20 }}><ActivityIndicator color={c.navDeep} /><T v="small" muted>Downloading… {Math.round(pct * 100)}%</T></View> : null}
            {err ? <Empty icon="cloud-offline-outline" title="Could not open" hint={err} action={{ label: 'Try again', onPress: fetchFile }} /> : null}
            {!busy && !err && !(isImage(info.ext) && local) ? <Card style={{ gap: 12, alignItems: 'stretch' }}><T v="head">{info.name}</T><T v="small" muted>{info.ext.toUpperCase()} file · opens in your phone’s viewer.</T><Btn kind="yellow" icon="document-text-outline" label="Open file" onPress={open} /></Card> : null}
            {local ? <View style={{ flexDirection: 'row', gap: 10 }}><Btn small kind="ghost" style={{ flex: 1 }} icon="open-outline" label="Open with…" onPress={open} />{item.downloadable !== false ? <Btn small kind="ghost" style={{ flex: 1 }} icon="share-social-outline" label="Share / save" onPress={() => shareLocal(local, info.ext)} /> : null}</View> : null}
          </View>)
        : info.kind === 'error' ? <Empty icon="alert-circle-outline" title={info.message} />
        : <Empty icon="document-outline" title="Nothing attached" hint="This item has no file or link." />}
    </Page>
  );
}
