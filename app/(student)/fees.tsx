import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import { useSession } from '../../src/core/session';
import { useQuery, friendlyError } from '../../src/data/hooks';
import { rows, one, where, orderBy } from '../../src/data/db';
import { download } from '../../src/lib/files';
import { Card, Empty, ErrorBox, Page, SkeletonList, T, Tag, Divider } from '../../src/ui/kit';
import { useTheme } from '../../src/ui/theme-context';
import { inr, monthLabel, fmtDate } from '../../src/lib/dates';

export default function Fees() {
  const { c } = useTheme(); const { me, h } = useSession();
  const d = useQuery<any>('fees', async hh => { const [inv, pay, st] = await Promise.all([rows(hh, 'fee_invoices', where('student_id', '==', me!.id), orderBy('period', 'desc')), rows(hh, 'fee_payments', where('student_id', '==', me!.id), orderBy('paid_on', 'desc')), one(hh, 'fee_settings/main')]); return { inv, pay, st }; });
  const [qr, setQr] = useState<string | null>(null);
  const qrPath = d.data?.st?.qr_path;
  useEffect(() => { let on = true; if (qrPath && h) download(h, qrPath, 'bcc-content', 'upi-qr.png').then(u => on && setQr(u)).catch(() => {}); return () => { on = false; }; }, [qrPath, h]);
  const inv: any[] = d.data?.inv ?? [], pay: any[] = d.data?.pay ?? [];
  const billed = inv.reduce((t, i) => t + Number(i.amount) + Number(i.adjustment || 0), 0), paid = inv.reduce((t, i) => t + Number(i.paid || 0), 0);
  const months = [...new Set(inv.map(i => i.period))] as string[];
  void FS;
  return (
    <Page title="Fees & Payments" subtitle="Dues, payment history and QR" back={false} onRefresh={d.refresh} refreshing={d.refreshing}>
      {d.loading ? <SkeletonList n={3} /> : d.error ? <ErrorBox message={friendlyError(d.error)} onRetry={d.refresh} /> : (<>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[['Billed', inr(billed), c.text], ['Paid', inr(paid), c.success], ['Due', inr(billed - paid), billed - paid > 0 ? c.danger : c.success]].map(([l, v, k]) => <Card key={l} flat style={{ flex: 1, padding: 12, alignItems: 'center' }}><T v="head" color={k} adjustsFontSizeToFit numberOfLines={1}>{v}</T><T v="small" muted>{l}</T></Card>)}
        </View>
        <Card style={{ gap: 4 }}>
          <T v="head" style={{ marginBottom: 6 }}>Month-wise dues</T>
          {months.length ? months.map((m, i) => { const r = inv.filter(x => x.period === m); const f = r.reduce((t, x) => t + Number(x.amount) + Number(x.adjustment || 0), 0), p = r.reduce((t, x) => t + Number(x.paid || 0), 0);
            return <View key={m}>{i ? <Divider /> : null}<View style={{ paddingVertical: 10, gap: 2 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="bodyM">{monthLabel(m)}</T><Tag tone={f - p > 0 ? 'red' : 'green'} label={f - p > 0 ? `Due ${inr(f - p)}` : 'Paid'} /></View><T v="small" muted>{r.map(x => `${x.category} ${inr(Number(x.amount) + Number(x.adjustment || 0))}`).join(' · ')}</T><T v="small" muted>Fee {inr(f)} · Paid {inr(p)}</T></View></View>; }) : <Empty icon="cash-outline" title="No fees generated yet" />}
        </Card>
        <Card style={{ gap: 4 }}>
          <T v="head" style={{ marginBottom: 6 }}>Payment history</T>
          {pay.length ? pay.map((p, i) => <View key={p.id}>{i ? <Divider /> : null}<View style={{ paddingVertical: 10 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><T v="bodyM">{inr(p.total_amount)}</T><Tag tone="grey" label={String(p.method || '').toUpperCase()} /></View><T v="small" muted>{fmtDate(p.paid_on)} · {p.receipt_no}</T></View></View>) : <Empty icon="time-outline" title="No payments recorded yet" />}
        </Card>
        <Card style={{ alignItems: 'center', gap: 8 }}>
          <T v="head">Pay by UPI</T>
          {qr ? <Image source={{ uri: qr }} style={{ width: 220, height: 220, borderRadius: 12, backgroundColor: '#fff' }} resizeMode="contain" accessibilityLabel="UPI payment QR code" /> : <T v="small" muted>{qrPath ? 'Loading QR…' : 'QR not available yet.'}</T>}
          {d.data?.st?.upi_id ? <T v="bodyM" selectable>{d.data.st.upi_id}</T> : null}
        </Card>
      </>)}
    </Page>
  );
}
