// "Ask Your Doubt": class-wide threaded comments on a lecture. Reads lectures/{id}/comments (class_no filter, as on the website) and
// posts through the postLectureComment callable. Students cannot delete (deleteLectureComment is admin-only on the backend).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useSession } from '../../core/session';
import { rows, where, orderBy, type Row } from '../../data/db';
import { Avatar, Btn, Skeleton, T, Tag } from '../../ui/kit';
import { useTheme } from '../../ui/theme-context';
import { useToast } from '../../ui/Toast';
import { fmtDate } from '../../lib/dates';
import { font } from '../../core/theme';
import { Ionicons } from '@expo/vector-icons';

interface Comment { author_name: string; author_role: string; body: string; parent_id: string | null; created_at: string; class_no: number }
const MAX_INDENT = 3;

export function useComments(lectureId: string) {
  const { h, me } = useSession(); const [list, setList] = useState<Row<Comment>[] | null>(null); const [error, setError] = useState(false);
  const load = useCallback(async () => {
    if (!h || !me?.student) return;
    try { setList(await rows<Comment>(h, `lectures/${lectureId}/comments`, where('class_no', '==', me.student.class_no), orderBy('created_at'))); setError(false); } catch { setError(true); }
  }, [h, me, lectureId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
  useEffect(() => { load(); }, [load]);
  return { list, error, reload: load };
}

export function Composer({ lectureId, replyTo, onCancelReply, onPosted }: { lectureId: string; replyTo: Row<Comment> | null; onCancelReply: () => void; onPosted: () => void }) {
  const { c } = useTheme(); const { h, me } = useSession(); const toast = useToast(); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const post = async () => {
    const body = text.trim(); if (!body || !h || busy) return;
    setBusy(true);
    try { await h.call('postLectureComment', { lecture_id: lectureId, body, parent_id: replyTo?.id ?? null }); setText(''); onCancelReply(); onPosted(); }
    catch (e: any) { toast(e.message || 'Could not post your comment.', 'err'); } finally { setBusy(false); }
  };
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 22, padding: 12, gap: 8, borderWidth: 1, borderColor: c.border }}>
      {replyTo ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><T v="small" muted>Replying to {replyTo.author_name}</T><Pressable onPress={onCancelReply} hitSlop={8}><T v="smallM" color={c.info}>Cancel reply</T></Pressable></View> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Avatar name={me?.full_name} path={me?.photo_path} size={38} />
        <TextInput value={text} onChangeText={setText} placeholder="Write a comment…" placeholderTextColor={c.textMuted} maxLength={500} multiline
          style={{ flex: 1, minHeight: 44, maxHeight: 110, borderRadius: 22, borderWidth: 1.5, borderColor: c.border, paddingHorizontal: 16, paddingVertical: 10, color: c.text, fontFamily: font.regular, fontSize: 15 }} />
        <Btn small kind="yellow" label="Post" onPress={post} busy={busy} disabled={!text.trim()} />
      </View>
    </View>
  );
}

export function Thread({ list, onReply }: { list: Row<Comment>[]; onReply: (c: Row<Comment>) => void }) {
  const { c } = useTheme(); const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const { byParent, byId } = useMemo(() => {
    const byId = new Map(list.map(x => [x.id, x])); const byParent = new Map<string | null, Row<Comment>[]>();
    for (const x of list) { const k = x.parent_id && byId.has(x.parent_id) ? x.parent_id : null; byParent.set(k, [...(byParent.get(k) ?? []), x]); }
    return { byParent, byId };
  }, [list]);
  const line = c.border === '#E7E4F2' ? '#D9D4EE' : '#4A4A58';
  const node = (x: Row<Comment>, depth: number): React.ReactNode => {
    const kids = depth < 40 ? byParent.get(x.id) ?? [] : []; const hide = collapsed.has(x.id); const parent = x.parent_id ? byId.get(x.parent_id) : null; const staff = x.author_role === 'admin' || x.author_role === 'teacher';
    return (
      <View key={x.id} style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Avatar name={x.author_name} size={depth ? 34 : 40} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}><T v="bodyM" style={{ fontFamily: font.semi }}>{x.author_name}</T>{staff ? <Tag label={x.author_role === 'admin' ? 'Admin' : 'Teacher'} /> : null}<T v="small" muted>{fmtDate(x.created_at)}</T></View>
            <T v="body" selectable>{parent ? <T v="body" style={{ backgroundColor: c.yellow, color: c.onYellow }}>@{parent.author_name} </T> : null}{x.body}</T>
            <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center', marginTop: 2 }}>
              <Pressable onPress={() => onReply(x)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Reply to ${x.author_name}`}><T v="bodyM" color={c.info}>Reply</T></Pressable>
              {kids.length ? <Pressable onPress={() => setCollapsed(s => { const n = new Set(s); if (n.has(x.id)) n.delete(x.id); else n.add(x.id); return n; })} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: c.textMuted }} /><T v="smallM" muted>{hide ? `Show ${kids.length} ${kids.length > 1 ? 'replies' : 'reply'}` : 'Hide replies'}</T></Pressable> : null}
            </View>
          </View>
        </View>
        {kids.length && !hide ? <View style={depth < MAX_INDENT ? { marginLeft: 19, paddingLeft: 16, borderLeftWidth: 3, borderLeftColor: line, borderBottomLeftRadius: 14 } : { marginLeft: 0 }}>{kids.map(k => node(k, depth + 1))}</View> : null}
      </View>
    );
  };
  return <View>{(byParent.get(null) ?? []).map(x => node(x, 0))}</View>;
}

export function ThreadLoading() { return <View style={{ gap: 14, marginTop: 14 }}>{[0, 1, 2].map(i => <View key={i} style={{ flexDirection: 'row', gap: 10 }}><Skeleton h={40} w={40} r={20} /><View style={{ flex: 1, gap: 8 }}><Skeleton h={12} w="40%" /><Skeleton h={12} /></View></View>)}<ActivityIndicator style={{ display: 'none' }} /></View>; }
export const commentIcon = <Ionicons name="chatbubble-outline" size={20} />;
