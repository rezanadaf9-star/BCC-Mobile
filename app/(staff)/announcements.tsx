import React, { useState } from 'react';
import { Alert, Switch, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, orderBy } from '../../src/data/db';
import { Sheet } from '../../src/ui/Sheet';
import { Btn, Card, Chips, Empty, ErrorBox, Field, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { useToast } from '../../src/ui/Toast';
import { fmtIST } from '../../src/lib/dates';
import { font } from '../../src/core/theme';

export default function AdminAnnouncements() {
  const { c } = useTheme(); const { me, h } = useSession(); const toast = useToast();
  const q = useQuery<any[]>('admin:announcements', hh => rows(hh, 'announcements', orderBy('publish_at', 'desc')));
  const cls = useQuery<any[]>('admin:cls-all', hh => rows(hh, 'classes', orderBy('sort_order')));
  const [form, setForm] = useState<any | null>(null); const [busy, setBusy] = useState(false);
  if (me && me.role !== 'admin') return <Redirect href="/(staff)" />;
  const input = { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, paddingHorizontal: 14, paddingVertical: 10, color: c.text, fontFamily: font.regular, fontSize: 15, backgroundColor: c.surface } as const;
  const save = async () => {
    const f = form; if (!f.title?.trim() || !f.body?.trim()) return toast('Title and message are required.', 'err'); setBusy(true);
    try { await h!.call('saveAnnouncement', { id: f.id || undefined, title: f.title.trim(), headline: f.headline?.trim() || null, body: f.body.trim(), accent: f.accent || 'navy', target_class: f.target === '' || f.target == null ? null : Number(f.target), publish_at: f.publish_at || new Date().toISOString(), is_active: f.is_active !== false }); toast('Saved.', 'ok'); setForm(null); q.refresh(); }
    catch (e: any) { toast(e.message || 'Could not save.', 'err'); } finally { setBusy(false); }
  };
  const act = async (name: string, payload: object, ok: string) => { try { await h!.call(name, payload); toast(ok, 'ok'); q.refresh(); } catch (e: any) { toast(e.message, 'err'); } };
  return (
    <Page title="Announcements" subtitle="Notices for students" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      <Btn kind="yellow" icon="add-circle-outline" label="New announcement" onPress={() => setForm({ accent: 'navy', target: '', is_active: true })} />
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(a => (
        <Card key={a.id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="head" style={{ flex: 1 }}>{a.title}</T><Tag tone={a.is_active ? 'green' : 'grey'} label={a.is_active ? 'Visible' : 'Hidden'} /></View>
          <T v="small" muted>{fmtIST(a.publish_at)} · {a.target_class == null ? 'All classes' : `Class ${a.target_class}`}</T><T v="body" numberOfLines={3}>{a.body}</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Btn small kind="ghost" label="Edit" onPress={() => setForm({ ...a, target: a.target_class ?? '' })} /><Btn small kind="ghost" label={a.is_active ? 'Hide' : 'Show'} onPress={() => act('setAnnouncementActive', { id: a.id, is_active: !a.is_active }, 'Updated.')} /><Btn small kind="ghost" icon="trash-outline" label="Delete" onPress={() => Alert.alert('Delete announcement?', a.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => act('deleteAnnouncement', { id: a.id }, 'Deleted.') }])} /></View>
        </Card>)) : <Card flat><Empty icon="megaphone-outline" title="No announcements yet" /></Card>}
      <Sheet open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit announcement' : 'New announcement'} maxH={0.92}>
        {form ? <>
          <Field label="Title"><TextInput value={form.title ?? ''} onChangeText={v => setForm({ ...form, title: v })} style={input} placeholderTextColor={c.textMuted} /></Field>
          <Field label="Headline (optional)"><TextInput value={form.headline ?? ''} onChangeText={v => setForm({ ...form, headline: v })} style={input} placeholderTextColor={c.textMuted} /></Field>
          <Field label="Message"><TextInput value={form.body ?? ''} onChangeText={v => setForm({ ...form, body: v })} style={[input, { minHeight: 110, textAlignVertical: 'top' }]} multiline placeholderTextColor={c.textMuted} /></Field>
          <Field label="Importance"><Chips value={form.accent || 'navy'} onChange={k => setForm({ ...form, accent: k })} items={[{ key: 'navy', label: 'Normal' }, { key: 'yellow', label: 'Important' }]} /></Field>
          <Field label="Audience"><Chips value={String(form.target ?? '')} onChange={k => setForm({ ...form, target: k })} items={[{ key: '', label: 'All classes' }, ...(cls.data ?? []).filter(k => k.is_active).map(k => ({ key: String(k.class_no), label: k.label }))]} /></Field>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Switch value={form.is_active !== false} onValueChange={v => setForm({ ...form, is_active: v })} trackColor={{ true: c.yellow, false: c.disabled }} thumbColor={form.is_active !== false ? c.navDeep : '#f4f3f4'} /><T v="body">Visible to students</T></View>
          <Btn kind="yellow" label="Save" onPress={save} busy={busy} />
        </> : null}
      </Sheet>
    </Page>
  );
}
