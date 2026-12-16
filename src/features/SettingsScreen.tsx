import React, { useEffect, useState } from 'react';
import { Alert, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '../core/session';
import { Btn, Card, Field, Page, Segmented, T } from '../ui/kit';
import { useTheme, type ThemeMode } from '../ui/theme-context';
import { useToast } from '../ui/Toast';
import { setSoundEnabled, soundEnabled } from '../lib/sound';
import { font } from '../core/theme';

export function SettingsScreen() {
  const { c, mode, setMode } = useTheme(); const { h, signOutCurrent } = useSession(); const toast = useToast(); const router = useRouter();
  const [snd, setSnd] = useState(true); const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { soundEnabled().then(setSnd); }, []);
  const change = async () => {
    if (pw.length < 8) return toast('Use at least 8 characters.', 'err'); if (pw !== pw2) return toast('The two passwords do not match.', 'err');
    setBusy(true); try { await h!.call('changeMyPassword', { password: pw }); setPw(''); setPw2(''); toast('Password changed. Your other devices were signed out.', 'ok'); } catch (e: any) { toast(e.message || 'Could not change the password.', 'err'); } finally { setBusy(false); }
  };
  const input = { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, paddingHorizontal: 14, color: c.text, fontFamily: font.regular, fontSize: 15, backgroundColor: c.surface } as const;
  return (
    <Page title="Settings" subtitle="Appearance, sound and security" back>
      <Card style={{ gap: 12 }}><T v="head">Appearance</T><Segmented<ThemeMode> value={mode} onChange={setMode} items={[{ key: 'system', label: 'System' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]} /></Card>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><T v="head">Result sound effects</T><T v="small" muted>Plays when a quiz or exam result appears.</T></View><Switch value={snd} onValueChange={v => { setSnd(v); setSoundEnabled(v); }} trackColor={{ true: c.yellow, false: c.disabled }} thumbColor={snd ? c.navDeep : '#f4f3f4'} /></Card>
      <Card style={{ gap: 12 }}><T v="head">Change password</T>
        <Field label="New password" hint="At least 8 characters."><TextInput value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" style={input} accessibilityLabel="New password" /></Field>
        <Field label="Confirm new password"><TextInput value={pw2} onChangeText={setPw2} secureTextEntry autoCapitalize="none" style={input} accessibilityLabel="Confirm new password" /></Field>
        <Btn label="Change password" onPress={change} busy={busy} disabled={!pw || !pw2} /></Card>
      <Btn kind="ghost" icon="log-out-outline" label="Log out this account" onPress={() => Alert.alert('Log out?', 'Your other saved accounts stay signed in.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: async () => { await signOutCurrent(); router.replace('/'); } }])} />
    </Page>
  );
}
