import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useSession } from '../core/session';
import { classLabel } from '../core/classes';
import { Avatar, Btn, Card, Divider, Page, T, Tag } from '../ui/kit';
import { useTheme } from '../ui/theme-context';
import { useToast } from '../ui/Toast';
import { font } from '../core/theme';
import { fmtDate } from '../lib/dates';

export function ProfileScreen() {
  const { me, h } = useSession(); const { c } = useTheme(); const toast = useToast();
  const [goal, setGoal] = useState<string>((me?.student as any)?.goal_message ?? ''); const [busy, setBusy] = useState(false);
  if (!me) return null; const s: any = me.student ?? {};
  const rows: [string, any][] = me.role === 'student' ? [['Student ID', me.login_id], ['Class', classLabel(s.class_no)], ['Roll number', s.roll_number], ['Admission no.', s.admission_no], ['Batch', s.batch], ['Date of birth', s.dob && /^\d{4}-/.test(s.dob) ? fmtDate(s.dob + 'T00:00:00+05:30') : s.dob], ['Father', s.father_name], ['Mother', s.mother_name], ['Phone', s.phone], ['Address', s.address]] : [['Login', me.login_id], ['Role', me.role === 'admin' ? 'Administrator' : 'Teacher']];
  const save = async () => { setBusy(true); try { await h!.call('setMyGoal', { text: goal }); toast('Your goal is saved.', 'ok'); } catch (e: any) { toast(e.message || 'Could not save.', 'err'); } finally { setBusy(false); } };
  return (
    <Page title="Profile" subtitle="Your details" back>
      <Card style={{ alignItems: 'center', gap: 8 }}><Avatar name={me.full_name} path={me.photo_path} size={88} /><T v="title">{me.full_name}</T><Tag label={me.role === 'student' ? 'Student' : me.role === 'admin' ? 'Admin' : 'Teacher'} /></Card>
      <Card flat>{rows.filter(([, v]) => v != null && v !== '').map(([k, v], i) => <View key={k}>{i ? <Divider /> : null}<View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11 }}><T v="small" muted>{k}</T><T v="bodyM" style={{ flex: 1, textAlign: 'right' }} selectable>{String(v)}</T></View></View>)}</Card>
      {me.role === 'student' ? <Card style={{ gap: 10 }}><T v="head">My goal</T><TextInput value={goal} onChangeText={setGoal} maxLength={200} multiline placeholder="What do you want to achieve this year?" placeholderTextColor={c.textMuted} style={{ minHeight: 72, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, padding: 12, color: c.text, fontFamily: font.regular, fontSize: 15, textAlignVertical: 'top' }} /><Btn small kind="yellow" label="Save goal" onPress={save} busy={busy} /></Card> : null}
    </Page>
  );
}
