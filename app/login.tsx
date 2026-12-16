// Login card per login_card_page*.jpg. No "Powered by" here (splash only).
import React, { useState } from 'react';
import { ActivityIndicator, BackHandler, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../src/core/session';
import { LoginError } from '../src/core/auth';
import { useTheme } from '../src/ui/theme-context';
import { font } from '../src/core/theme';

type Portal = 'student' | 'teacher';
export default function Login() {
  const { c } = useTheme(); const ins = useSafeAreaInsets(); const router = useRouter();
  const { signIn, status, me, addingAccount, cancelAdd, notice } = useSession();
  const [portal, setPortal] = useState<Portal>('student');
  const [id, setId] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);

  // Android back: when adding an account, go back to the signed-in account instead of closing the app
  React.useEffect(() => {
    if (!addingAccount) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { cancelAdd(); router.replace('/'); return true; });
    return () => sub.remove();
  }, [addingAccount, cancelAdd, router]);

  if (status === 'ready' && me && !addingAccount) return <Redirect href="/" />;
  const submit = async () => {
    if (busy) return; setErr(null);
    if (!id.trim()) return setErr(portal === 'student' ? 'Enter your Student ID.' : 'Enter your Teacher ID (email).');
    setBusy(true);
    try { await signIn(portal, id, pw); router.replace('/'); }
    catch (e) { setErr(e instanceof LoginError ? e.message : 'Sign in failed. Please try again.'); }
    finally { setBusy(false); }
  };
  const label = portal === 'student' ? 'Student' : 'Teacher';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.paleYellow }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ backgroundColor: c.paleYellow }} contentContainerStyle={{ flexGrow: 1, backgroundColor: c.paleYellow }} bounces={false}>
        <View style={[s.head, { backgroundColor: c.navy, paddingTop: ins.top + 28 }]}>
          <Image source={require('../assets/images/logo.png')} style={s.logo} resizeMode="contain" />
          <Text style={[s.brand, { color: c.yellow }]}>BRILLIANT COACHING CENTRE</Text>
          <Text style={[s.sub, { color: c.yellow }]}>Student & Teacher Portal</Text>
        </View>
        <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[s.tabs, { backgroundColor: c.surfaceAlt }]}>
            {(['student', 'teacher'] as Portal[]).map(p => (
              <Pressable key={p} onPress={() => { setPortal(p); setErr(null); }} style={[s.tab, portal === p && { backgroundColor: c.yellow }]} accessibilityRole="tab" accessibilityState={{ selected: portal === p }}>
                <Text style={[s.tabTxt, { color: portal === p ? c.onYellow : c.textMuted }]}>{p === 'student' ? 'Student' : 'Teacher'}</Text>
              </Pressable>))}
          </View>
          <Text style={[s.lbl, { color: c.text }]}>Enter ID</Text>
          <TextInput value={id} onChangeText={setId} placeholder={`Enter your ${label} ID`} placeholderTextColor={c.textMuted} autoCapitalize="none" autoCorrect={false}
            keyboardType={portal === 'teacher' ? 'email-address' : 'default'} textContentType="username" returnKeyType="next" style={[s.input, { color: c.text, borderColor: c.border, backgroundColor: c.surface }]} />
          <Text style={[s.lbl, { color: c.text }]}>Enter password</Text>
          <View style={[s.input, s.pwRow, { borderColor: c.border, backgroundColor: c.surface }]}>
            <TextInput value={pw} onChangeText={setPw} placeholder="Enter your password" placeholderTextColor={c.textMuted} secureTextEntry={!show} autoCapitalize="none" textContentType="password"
              onSubmitEditing={submit} returnKeyType="go" style={{ flex: 1, color: c.text, fontFamily: font.regular, fontSize: 16 }} />
            <Pressable onPress={() => setShow(v => !v)} hitSlop={12} accessibilityLabel={show ? 'Hide password' : 'Show password'}><Text style={{ color: c.text, fontFamily: font.semi }}>{show ? 'Hide' : 'Show'}</Text></Pressable>
          </View>
          {(err || notice) && <Text style={{ color: err ? c.danger : c.textMuted, fontFamily: font.medium, marginTop: 10 }} accessibilityLiveRegion="polite">{err ?? notice}</Text>}
          <Pressable onPress={submit} disabled={busy} style={({ pressed }) => [s.btn, { backgroundColor: c.navy, opacity: pressed || busy ? 0.85 : 1 }]} accessibilityRole="button">
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Login</Text>}
          </Pressable>
          <Text style={[s.hint, { color: c.textMuted }]}>{label} login: use the {label} ID given by BCC.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  head: { alignItems: 'center', paddingBottom: 96, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 },
  logo: { width: 114, height: 119 },
  brand: { fontFamily: font.bold, fontSize: 15.5, letterSpacing: 2.2, marginTop: 20 },
  sub: { fontFamily: font.medium, fontSize: 14, marginTop: 12 },
  card: { marginHorizontal: 18, marginTop: -64, borderRadius: 30, padding: 18, borderWidth: StyleSheet.hairlineWidth, elevation: 6, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  tabs: { flexDirection: 'row', borderRadius: 18, padding: 4 },
  tab: { flex: 1, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabTxt: { fontFamily: font.semi, fontSize: 16 },
  lbl: { fontFamily: font.medium, fontSize: 14, marginTop: 20, marginBottom: 8 },
  input: { height: 52, borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 16 },
  pwRow: { flexDirection: 'row', alignItems: 'center' },
  btn: { height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  btnTxt: { color: '#fff', fontFamily: font.bold, fontSize: 17 },
  hint: { fontFamily: font.regular, fontSize: 12.5, textAlign: 'center', marginTop: 12 },
});
