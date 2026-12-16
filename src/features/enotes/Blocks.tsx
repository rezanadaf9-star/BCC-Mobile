// Native renderer for Study Notes blocks (same block schema as js/shared/bcc-enotes-render.js). No HTML, no WebView, no script execution:
// only known block types are drawn; anything else is skipped.
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSession } from '../../core/session';
import { useTheme } from '../../ui/theme-context';
import { YouTubeStage } from '../../ui/YouTubeStage';
import { font } from '../../core/theme';
import { T } from '../../ui/kit';
import { mathText, mapAll, SUP, SUB, type MathNode } from '../../lib/math';
export { mathText };

type Run = { t?: string; b?: boolean; i?: boolean; u?: boolean; strike?: boolean; script?: 'sub' | 'sup'; color?: string; highlight?: string; size?: number; href?: string; math?: MathNode[] };
export type Block = { type: string; [k: string]: any };
const hex = (v?: string) => (typeof v === 'string' && /^[0-9a-f]{6}$/i.test(v) ? '#' + v : undefined);
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

function Runs({ runs, base }: { runs?: Run[]; base?: object }) {
  const { c, dark } = useTheme();
  return <Text style={base}>{(runs ?? []).map((r, i) => {
    if (r.math) return <Text key={i} style={{ fontStyle: 'italic' }}>{mathText(r.math)}</Text>;
    let color = hex(r.color); if (color && dark && lum(color) < 0.4) color = undefined; if (color && !dark && lum(color) > 0.8) color = undefined; // keep text readable in both themes
    let bg = hex(r.highlight); if (bg && dark) bg = undefined;
    let t = r.t ?? ''; if (r.script) { const m = mapAll(t, r.script === 'sup' ? SUP : SUB); if (m) t = m; }
    const style: any = { fontFamily: r.b ? font.bold : r.i ? undefined : undefined, fontStyle: r.i ? 'italic' : undefined, fontWeight: r.b ? '700' : undefined, color: color ?? (r.href ? c.info : undefined), backgroundColor: bg, textDecorationLine: [r.u || r.href ? 'underline' : '', r.strike ? 'line-through' : ''].filter(Boolean).join(' ') || undefined };
    if (r.script && t === (r.t ?? '')) { style.fontSize = 11; }
    return <Text key={i} style={style}>{t}</Text>;
  })}</Text>;
}

function EnoteImage({ id, block }: { id: string; block: Block }) {
  const { h } = useSession(); const { c } = useTheme(); const [uri, setUri] = useState<string | null>(null); const [ratio, setRatio] = useState(1.6); const [failed, setFailed] = useState(false);
  useEffect(() => { let on = true; (async () => {
    try { const r = await h!.call<any>('readEnoteImage', { id, path: block.path, preview: false }); if (on && ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(r?.contentType) && /^[A-Za-z0-9+/=]+$/.test(r.base64 || '')) { const u = `data:${r.contentType};base64,${r.base64}`; setUri(u); Image.getSize(u, (w, hh) => on && hh && setRatio(w / hh), () => {}); } else if (on) setFailed(true); } catch { if (on) setFailed(true); }
  })(); return () => { on = false; }; }, [h, id, block.path]);
  return (
    <View style={{ marginVertical: 10, gap: 6 }}>
      {uri ? <Image source={{ uri }} accessibilityLabel={block.alt || undefined} style={{ width: '100%', aspectRatio: ratio, borderRadius: 10, backgroundColor: c.surfaceAlt }} resizeMode="contain" /> : <View style={{ width: '100%', aspectRatio: 1.6, borderRadius: 10, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={failed ? 'image-outline' : 'hourglass-outline'} size={26} color={c.textMuted} /></View>}
      {block.caption ? <T v="small" muted style={{ textAlign: 'center' }}>{block.caption}</T> : null}
    </View>);
}

export function Blocks({ blocks, articleId, width }: { blocks: Block[]; articleId: string; width: number }) {
  const { c } = useTheme();
  const body = { fontFamily: font.regular, fontSize: 16, lineHeight: 26, color: c.text };
  const render = (b: Block, k: number): React.ReactNode => {
    switch (b.type) {
      case 'heading': { const l = Math.min(4, Math.max(1, b.level | 0)); const sz = [24, 21, 18.5, 17][l - 1];
        return <View key={k} style={{ marginTop: 18, marginBottom: 6 }}>{Array.isArray(b.runs) ? <Runs runs={b.runs} base={{ fontFamily: font.bold, fontSize: sz, lineHeight: sz * 1.35, color: c.text }} /> : <Text style={{ fontFamily: font.bold, fontSize: sz, lineHeight: sz * 1.35, color: c.text }}>{b.text}</Text>}</View>; }
      case 'paragraph': return <View key={k} style={{ marginVertical: 5 }}><Runs runs={b.runs?.length ? b.runs : [{ t: ' ' }]} base={{ ...body, textAlign: ['center', 'right', 'justify'].includes(b.layout?.align) ? b.layout.align : 'left' }} /></View>;
      case 'callout': return <View key={k} style={{ flexDirection: 'row', gap: 10, backgroundColor: c.yellowSoft, borderRadius: 14, padding: 14, marginVertical: 10, borderLeftWidth: 4, borderLeftColor: c.yellow }}><Ionicons name="bulb" size={20} color={c.text} /><View style={{ flex: 1 }}><Runs runs={b.runs} base={body} /></View></View>;
      case 'list': return <View key={k} style={{ marginVertical: 6, gap: 4 }}>{(b.items || []).map((it: Run[], n: number) => <View key={n} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ ...body, width: 24, textAlign: 'right' }}>{b.ordered ? `${n + 1}.` : '•'}</Text><View style={{ flex: 1 }}><Runs runs={it} base={body} /></View></View>)}</View>;
      case 'wordList': { const st = Math.trunc(b.start || 1); const lvl = Math.min(8, Math.max(0, b.level | 0));
        const mark = (n: number) => { const x = st + n; switch (b.marker) { case 'bullet': return '•'; case 'upperLetter': return String.fromCharCode(64 + (((x - 1) % 26) + 1)) + '.'; case 'lowerLetter': return String.fromCharCode(96 + (((x - 1) % 26) + 1)) + '.'; case 'upperRoman': return toRoman(x) + '.'; case 'lowerRoman': return toRoman(x).toLowerCase() + '.'; default: return x + '.'; } };
        return <View key={k} style={{ marginVertical: 6, gap: 4, paddingLeft: lvl * 14 }}>{(b.items || []).map((it: any, n: number) => <View key={n} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ ...body, width: 28, textAlign: 'right' }}>{mark(n)}</Text><View style={{ flex: 1 }}><Runs runs={Array.isArray(it) ? it : it?.runs} base={body} /></View></View>)}</View>; }
      case 'table': return <ScrollView key={k} horizontal showsHorizontalScrollIndicator style={{ marginVertical: 10 }}><View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 10, overflow: 'hidden' }}>{(b.rows || []).map((r: string[], n: number) => <View key={n} style={{ flexDirection: 'row', backgroundColor: n === 0 ? c.surfaceAlt : c.surface }}>{r.map((cell, j) => <View key={j} style={{ minWidth: 110, maxWidth: 240, padding: 9, borderRightWidth: j < r.length - 1 ? 1 : 0, borderTopWidth: n ? 1 : 0, borderColor: c.border }}><Text style={{ fontFamily: n === 0 ? font.semi : font.regular, fontSize: 14, lineHeight: 20, color: c.text }}>{String(cell)}</Text></View>)}</View>)}</View></ScrollView>;
      case 'wordTable': { const cols: number[] = (b.columns || []).map((n: number) => Number(n) || 1); const total = cols.reduce((a, n) => a + n, 0) || 1; const w = Math.max(width, 120 * (cols.length || 2));
        return <ScrollView key={k} horizontal style={{ marginVertical: 10 }}><View style={{ width: w, borderWidth: 1, borderColor: c.border }}>{(b.rows || []).map((row: any, n: number) => <View key={n} style={{ flexDirection: 'row', backgroundColor: row.header ? c.surfaceAlt : c.surface }}>{(row.cells || []).map((cell: any, j: number) => <View key={j} style={{ width: (cols[j] ?? 1) / total * w * (Math.min(24, cell.colspan || 1)), padding: 8, borderWidth: 0.5, borderColor: c.border, backgroundColor: hex(cell.fill) && lum(hex(cell.fill)!) > 0.6 && !false ? hex(cell.fill) : undefined }}>{(cell.blocks || []).map((x: Block, q: number) => render(x, q))}</View>)}</View>)}</View></ScrollView>; }
      case 'image': return /^[\w./-]+$/.test(b.path || '') ? <EnoteImage key={k} id={articleId} block={b} /> : null;
      case 'equation': return <View key={k} style={{ marginVertical: 8, alignItems: 'center' }}><Text style={{ ...body, fontStyle: 'italic', fontSize: 18 }}>{mathText(b.math)}</Text></View>;
      case 'youtube': return /^[A-Za-z0-9_-]{11}$/.test(b.video_id || '') ? <View key={k} style={{ marginVertical: 10, gap: 6 }}><YouTubeStage id={b.video_id} width={width} />{b.caption ? <T v="small" muted>{b.caption}</T> : null}</View> : null;
      case 'divider': return <View key={k} style={{ height: 1, backgroundColor: c.border, marginVertical: 14 }} />;
      case 'pageBreak': return <View key={k} style={{ height: 1, backgroundColor: c.border, marginVertical: 18, opacity: 0.6 }} />;
      default: return null;
    }
  };
  return <View>{blocks.map(render)}</View>;
}
function toRoman(n: number) { const m: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let o = ''; for (const [v, s] of m) while (n >= v) { o += s; n -= v; } return o; }
