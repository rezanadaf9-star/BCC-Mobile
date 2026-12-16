import React, { useState } from 'react';
import { Linking, View } from 'react-native';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, where, orderBy } from '../../src/data/db';
import { parseHttps } from '../../src/lib/materials';
import { Btn, Card, Chips, Empty, ErrorBox, Page, SkeletonList, T, Tag } from '../../src/ui/kit';
import { useToast } from '../../src/ui/Toast';

export default function AiHub() {
  const { me } = useSession(); const toast = useToast(); const classNo = me?.student?.class_no ?? 0; const [type, setType] = useState('all');
  const q = useQuery<any[]>('ai-hub', h => rows(h, 'notebooklm_resources', where('class_no', '==', classNo), where('is_active', '==', true), orderBy('created_at', 'desc')));
  const types = [...new Set((q.data ?? []).map(r => String(r.resource_type || 'resource')))]; const list = (q.data ?? []).filter(r => type === 'all' || String(r.resource_type || 'resource') === type);
  const label = (s: string) => s.replace(/[_-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return (
    <Page title="AI Study Hub" subtitle="AI-assisted study material" back={false} onRefresh={q.refresh} refreshing={q.refreshing}>
      {types.length > 1 ? <Chips value={type} onChange={setType} items={[{ key: 'all', label: 'All' }, ...types.map(t => ({ key: t, label: label(t) }))]} /> : null}
      {q.loading ? <SkeletonList n={3} /> : q.error ? <ErrorBox message={friendlyError(q.error)} onRetry={q.refresh} /> : list.length ? list.map(r => (
        <Card key={r.id} style={{ gap: 8 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T v="head" style={{ flex: 1 }}>{r.title}</T><Tag tone="grey" label={label(String(r.resource_type || 'resource'))} /></View>
          <Btn small kind="yellow" icon="open-outline" label="Open resource" onPress={() => { const u = parseHttps(r.url); if (u) Linking.openURL(u.href).catch(() => toast('Could not open the link.', 'err')); else toast('This link is not available.', 'err'); }} /></Card>)) : <Card flat><Empty icon="sparkles-outline" title="No resources yet" hint="Your teachers add AI study resources here." /></Card>}
    </Page>
  );
}
