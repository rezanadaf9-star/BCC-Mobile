// Profile + saved-accounts sheet (opened from the header avatar in every portal).
import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Sheet } from '../ui/Sheet';
import { Avatar, Btn, Card, Divider, T, Tag } from '../ui/kit';
import { useTheme } from '../ui/theme-context';
import { useSession } from '../core/session';
import { classLabel } from '../core/classes';
import { useToast } from '../ui/Toast';
import { MAX_ACCOUNTS } from '../core/accounts';

export function AccountSheet({ open, onClose, profileRoute }: { open: boolean; onClose: () => void; profileRoute: string }) {
  const { c } = useTheme(); const router = useRouter(); const toast = useToast();
  const { me, accounts, switchTo, signOutCurrent, signOutAll, removeAccount, startAddAccount } = useSession();
  const [busy, setBusy] = useState<string | null>(null);
  if (!me) return null;
  const others = accounts.filter(a => a.id !== me.id);
  const run = async (k: string, fn: () => Promise<void>) => { setBusy(k); try { await fn(); } catch (e: any) { toast(e?.message || 'Something went wrong.', 'err'); } finally { setBusy(null); } };
  const confirm = (title: string, msg: string, ok: string, fn: () => void) => Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: ok, style: 'destructive', onPress: fn }]);
  return (
    <Sheet open={open} onClose={onClose} title="Account">
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={me.full_name} path={me.photo_path} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="head" numberOfLines={1}>{me.full_name}</T>
            <T v="small" muted numberOfLines={1}>{me.login_id}</T>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
              <Tag label={me.role === 'student' ? 'Student' : me.role === 'admin' ? 'Admin' : 'Teacher'} />
              {me.student ? <Tag tone="grey" label={`${classLabel(me.student.class_no)}${me.student.roll_number ? ' · Roll ' + me.student.roll_number : ''}`} /> : null}
            </View>
          </View>
        </View>
        <Btn small kind="ghost" icon="person-circle-outline" label="View profile" onPress={() => { onClose(); router.push(profileRoute as any); }} />
      </Card>
      <T v="cap" muted style={{ marginTop: 6, letterSpacing: 1 }}>LOGIN ACCOUNTS ON THIS DEVICE</T>
      <Card flat style={{ paddingVertical: 4 }}>
        {others.length === 0 ? <T v="small" muted style={{ paddingVertical: 12 }}>No other accounts saved. Add one to switch quickly.</T> : null}
        {others.map((a, i) => (
          <View key={a.id}>
            {i ? <Divider /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 }}>
              <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }} onPress={() => run('sw' + a.id, async () => { await switchTo(a.id); onClose(); router.replace('/'); })} accessibilityRole="button" accessibilityLabel={`Switch to ${a.name}`}>
                <Avatar name={a.name} size={40} />
                <View style={{ flex: 1 }}><T v="bodyM" numberOfLines={1}>{a.name}</T><T v="small" muted>{a.role === 'student' ? `Student${a.classNo != null ? ' · ' + classLabel(a.classNo) : ''}` : a.role === 'admin' ? 'Admin' : 'Teacher'}</T></View>
                {busy === 'sw' + a.id ? <T v="small" muted>Switching…</T> : <Ionicons name="swap-horizontal" size={20} color={c.text} />}
              </Pressable>
              <Pressable hitSlop={10} accessibilityLabel={`Remove ${a.name} from this device`} onPress={() => confirm('Remove account?', `${a.name} will be signed out on this device. Other accounts stay signed in.`, 'Remove', () => run('rm' + a.id, () => removeAccount(a.id)))}><Ionicons name="trash-outline" size={20} color={c.danger} /></Pressable>
            </View>
          </View>))}
      </Card>
      {accounts.length < MAX_ACCOUNTS ? <Btn kind="yellow" icon="person-add-outline" label="Add account" onPress={() => { onClose(); startAddAccount(); router.push('/login'); }} /> : <T v="small" muted>You can save up to {MAX_ACCOUNTS} accounts on this device.</T>}
      <Btn kind="ghost" icon="log-out-outline" label="Log out this account" busy={busy === 'out'} onPress={() => confirm('Log out?', `Sign out ${me.full_name}? Your other saved accounts stay signed in.`, 'Log out', () => run('out', async () => { await signOutCurrent(); onClose(); router.replace('/'); }))} />
      {accounts.length > 1 ? <Btn small kind="ghost" label="Log out of all accounts" onPress={() => confirm('Log out of all?', 'All saved accounts on this device will be signed out.', 'Log out all', () => run('all', async () => { await signOutAll(); onClose(); router.replace('/'); }))} /> : null}
    </Sheet>
  );
}
