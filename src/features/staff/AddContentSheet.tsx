// Publish a lecture / note / homework. Same body as the website's saveContent call (staff-content.js); the server validates everything.
import React, { useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { putFile, ref } from '@react-native-firebase/storage';
import { Sheet } from '../../ui/Sheet';
import { Btn, Field, Segmented, T } from '../../ui/kit';
import { useTheme } from '../../ui/theme-context';
import { useSession } from '../../core/session';
import { useToast } from '../../ui/Toast';
import { font } from '../../core/theme';

type Type = 'lectures' | 'notes' | 'homework'; type Src = 'youtube' | 'live' | 'gdrive' | 'onedrive' | 'upload';
const LINK_OK = { gdrive: /^https:\/\/(drive|docs)\.google\.com\//, onedrive: /^https:\/\/(1drv\.ms|onedrive\.live\.com|[\w-]+\.sharepoint\.com)\// };
const EXT_OK = ['pdf', 'jpg', 'jpeg', 'png', 'docx'];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function AddContentSheet({ open, onClose, type, classNo, subjectId, onDone }: { open: boolean; onClose: () => void; type: Type; classNo: number; subjectId: string; onDone: () => void }) {
  const { c } = useTheme(); const { h } = useSession(); const toast = useToast();
  const [src, setSrc] = useState<Src>(type === 'lectures' ? 'youtube' : 'upload'); const [title, setTitle] = useState(''); const [desc, setDesc] = useState(''); const [instr, setInstr] = useState(''); const [due, setDue] = useState('');
  const [yt, setYt] = useState(''); const [lk, setLk] = useState(''); const [when, setWhen] = useState(''); const [dl, setDl] = useState(false); const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null); const [busy, setBusy] = useState(false); const [pct, setPct] = useState<number | null>(null);
  const input = { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: c.border, paddingHorizontal: 14, paddingVertical: 10, color: c.text, fontFamily: font.regular, fontSize: 15, backgroundColor: c.surface } as const;
  const sources: { key: Src; label: string }[] = [...(type === 'lectures' ? [{ key: 'youtube' as Src, label: 'YouTube' }, { key: 'live' as Src, label: 'Live' }] : []), { key: 'upload', label: 'Upload' }, { key: 'gdrive', label: 'Drive' }, { key: 'onedrive', label: 'OneDrive' }];
  const pick = async () => { const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], copyToCacheDirectory: true }); if (!r.canceled) setFile(r.assets[0]); };
  const publish = async () => {
    if (!h || busy) return; if (!title.trim()) return toast('Enter a title.', 'err');
    const body: Record<string, any> = { type, class_no: classNo, subject_id: subjectId, title: title.trim(), source: src, description: desc || null, instructions: instr || null, due_date: due || null };
    let uploaded: string | null = null;
    try {
      if (src === 'youtube' || src === 'live') { if (!/youtu/.test(yt)) throw new Error('Paste a valid YouTube link.'); body.youtube_url = yt.trim(); }
      if (src === 'gdrive' || src === 'onedrive') { if (!LINK_OK[src].test(lk.trim())) throw new Error(`That does not look like a ${src === 'gdrive' ? 'Google Drive' : 'OneDrive'} link.`); body.link_url = lk.trim(); body.downloadable = dl; }
      if (src === 'live') { const t = Date.parse(when.trim().replace(' ', 'T') + ':00+05:30'); if (!Number.isFinite(t) || t <= Date.now()) throw new Error('Enter a future start time as YYYY-MM-DD HH:mm (India time).'); body.scheduled_at = new Date(t).toISOString(); }
      setBusy(true);
      if (src === 'upload') {
        if (!file) throw new Error('Choose a file to upload.');
        const ext = (file.name.split('.').pop() || '').toLowerCase(); if (!EXT_OK.includes(ext)) throw new Error('Files must be PDF, JPG, PNG or DOCX.');
        if (ext === 'docx' && (file.size ?? 0) > 6 * 1024 * 1024) throw new Error('Word documents may be up to 6 MB.'); if ((file.size ?? 0) > 15 * 1024 * 1024) throw new Error('The file is larger than 15 MB.');
        const path = `${type}/${classNo}/${uid()}.${ext}`; setPct(0);
        const task = putFile(ref(h.storage, `bcc-content/${path}`), file.uri.replace(/^file:\/\//, ''), { contentType: ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : file.mimeType });
        task.on('state_changed', s => setPct(Math.round((s.bytesTransferred * 100) / (s.totalBytes || 1)))); await task; uploaded = path; body.file_path = path;
      }
      await h.call('saveContent', body); toast('Published.', 'ok'); setTitle(''); setDesc(''); setInstr(''); setDue(''); setYt(''); setLk(''); setFile(null); onDone(); onClose();
    } catch (e: any) { toast(e.message || 'Could not publish.', 'err'); if (uploaded) { try { const { deleteObject } = await import('@react-native-firebase/storage'); await deleteObject(ref(h.storage, `bcc-content/${uploaded}`)); } catch { /* orphan cleanup is best-effort */ } } }
    finally { setBusy(false); setPct(null); }
  };
  return (
    <Sheet open={open} onClose={onClose} title={`Add ${type === 'lectures' ? 'lecture' : type === 'notes' ? 'notes' : 'homework'}`} maxH={0.92}>
      <Segmented<Src> value={src} onChange={setSrc} items={sources} />
      <Field label="Title"><TextInput value={title} onChangeText={setTitle} style={input} placeholder="Title" placeholderTextColor={c.textMuted} /></Field>
      <Field label="Description (optional)"><TextInput value={desc} onChangeText={setDesc} style={[input, { minHeight: 70, textAlignVertical: 'top' }]} multiline placeholderTextColor={c.textMuted} /></Field>
      {type === 'homework' ? <><Field label="Instructions (optional)"><TextInput value={instr} onChangeText={setInstr} style={[input, { minHeight: 70, textAlignVertical: 'top' }]} multiline placeholderTextColor={c.textMuted} /></Field><Field label="Due date (YYYY-MM-DD)"><TextInput value={due} onChangeText={setDue} style={input} placeholder="2026-12-31" placeholderTextColor={c.textMuted} keyboardType="numbers-and-punctuation" /></Field></> : null}
      {src === 'youtube' || src === 'live' ? <Field label="YouTube link"><TextInput value={yt} onChangeText={setYt} style={input} autoCapitalize="none" keyboardType="url" placeholder="https://youtu.be/…" placeholderTextColor={c.textMuted} /></Field> : null}
      {src === 'live' ? <Field label="Starts at (India time)" hint="Format: YYYY-MM-DD HH:mm"><TextInput value={when} onChangeText={setWhen} style={input} placeholder="2026-12-20 16:30" placeholderTextColor={c.textMuted} keyboardType="numbers-and-punctuation" /></Field> : null}
      {src === 'gdrive' || src === 'onedrive' ? <><Field label={src === 'gdrive' ? 'Google Drive link' : 'OneDrive link'}><TextInput value={lk} onChangeText={setLk} style={input} autoCapitalize="none" keyboardType="url" placeholderTextColor={c.textMuted} /></Field><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Switch value={dl} onValueChange={setDl} trackColor={{ true: c.yellow, false: c.disabled }} thumbColor={dl ? c.navDeep : '#f4f3f4'} /><T v="body">Students may download</T></View></> : null}
      {src === 'upload' ? <Field label="File" hint="PDF, JPG, PNG up to 15 MB; DOCX up to 6 MB"><Btn small kind="ghost" icon="attach" label={file ? file.name : 'Choose file'} onPress={pick} /></Field> : null}
      {pct != null ? <T v="small" muted>Uploading… {pct}%</T> : null}
      <Btn kind="yellow" label="Publish" onPress={publish} busy={busy} />
    </Sheet>
  );
}
