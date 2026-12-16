// Admin: class list and class-wise feature switches. Writes classes/{n}.features directly (the same write the website's "Save features" does);
// the student app reads the same document, so a saved switch changes every student's navigation on their next refresh.
import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import { Redirect } from 'expo-router';
import { doc, updateDoc } from '@react-native-firebase/firestore';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { allClasses, FEATURES } from '../../src/data/staff';
import { Sheet } from '../../src/ui/Sheet';
import { Btn, Card, Divider, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { useToast } from '../../src/ui/Toast';

export default function AdminClasses() {
  const { c } = useTheme(); const { me, h } = useSession(); const toast = useToast();
  const q = useQuery<any[]>('admin:classes', hh => allClasses(hh)); const [cls, setCls] = useState<any | null>(null); const [map, setMap] = useState<Record<string, boolean>>({}); const [busy, setBusy] = useState(false);
  if (me && me.role !== 'admin') return <Redirect href="/(staff)" />;
  const open = (k: any) => { setCls(k); setMap({ ...(k.features ?? {}) }); };
  const save = async () => { if (!cls) return; setBusy(true); try { await updateDoc(doc(h!.db, 'classes', String(cls.class_no)), { features: map, features_updated_at: new Date().toISOString() }); toast('Features saved.', 'ok'); setCls(null); q.refresh(); } catch (e: any) { toast(e.message || 'Could not save (admin only).', 'err'); } finally { setBusy(false); } };
  const active = async (k: any) => { try { await updateDoc(doc(h!.db, 'classes', String(k.class_no)), { is_active: !k.is_active }); q.refresh(); } catch (e: any) { toast(e.message, 'err'); } };
  return (
    <Page title="Classes & Features" subtitle="Class-wise access for students" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {q.loading ? <SkeletonList n={4} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : q.data?.length ? q.data.map(k => {
        const n = Object.values(k.features ?? {}).filter(Boolean).length;
        return <Card key={k.class_no} style={{ gap: 8 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><T v="head">{k.label}</T><Tag tone={k.is_active ? 'green' : 'grey'} label={k.is_active ? 'Active' : 'Inactive'} /></View><T v="small" muted>{n} of {FEATURES.length} features on</T><View style={{ flexDirection: 'row', gap: 8 }}><Btn small kind="yellow" style={{ flex: 1 }} icon="options-outline" label="Features" onPress={() => open(k)} /><Btn small kind="ghost" label={k.is_active ? 'Deactivate' : 'Activate'} onPress={() => active(k)} /></View></Card>; }) : <Card flat><Empty icon="school-outline" title="No classes yet" hint="Add the standard classes from the website (Classes & Features > Add missing classes)." /></Card>}
      <Sheet open={!!cls} onClose={() => setCls(null)} title={cls ? `${cls.label}: features` : ''} maxH={0.92}>
        <T v="small" muted>Students of this class only see what is switched on. Attendance also needs the global attendance setting.</T>
        <Card flat style={{ paddingVertical: 2 }}>{FEATURES.map((f, i) => <View key={f.key}>{i ? <Divider /> : null}<View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, gap: 10 }}><View style={{ flex: 1 }}><T v="bodyM">{f.label}</T>{f.hint ? <T v="small" muted>{f.hint}</T> : null}</View><Switch value={!!map[f.key]} onValueChange={v => setMap(o => ({ ...o, [f.key]: v }))} trackColor={{ true: c.yellow, false: c.disabled }} thumbColor={map[f.key] ? c.navDeep : '#f4f3f4'} accessibilityLabel={f.label} /></View></View>)}</Card>
        <Btn kind="yellow" label="Save features" onPress={save} busy={busy} />
      </Sheet>
    </Page>
  );
}
