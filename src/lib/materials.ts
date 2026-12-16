// Same decisions as the website's js/shared/viewer.js classify(): what is this item and how may it be opened?
export interface MaterialLike { title?: string; source_type?: string; youtube_url?: string; link_url?: string; file_path?: string; file_type?: string; downloadable?: boolean }
export type Opened =
  | { kind: 'youtube'; id: string }
  | { kind: 'embed'; url: string; open: string }
  | { kind: 'external'; url: string; note: string }
  | { kind: 'file'; path: string; ext: string; name: string }
  | { kind: 'error'; message: string } | { kind: 'none' };

const YT_HOSTS = ['youtu.be', 'www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'];
export const ytId = (u?: string | null) => (String(u || '').match(/(?:youtu\.be\/|v=|embed\/|live\/|shorts\/)([A-Za-z0-9_-]{11})/) || [])[1];
const driveId = (u: string) => (u.match(/\/d\/([A-Za-z0-9_-]{10,})|[?&]id=([A-Za-z0-9_-]{10,})/) || []).slice(1).find(Boolean);
/** https-only URL parse without the (incomplete) React Native URL class. */
export function parseHttps(u?: string | null): { host: string; path: string; href: string } | null {
  const m = /^https:\/\/([^/?#:@]+)(:\d+)?([^?#]*)/i.exec(String(u || '').trim());
  return m ? { host: m[1].toLowerCase(), path: m[3] || '/', href: String(u).trim() } : null;
}
export const sourceLabel: Record<string, string> = { youtube: 'YouTube', upload: 'Uploaded', gdrive: 'Google Drive', onedrive: 'OneDrive', link: 'Link' };

export function classify(it: MaterialLike): Opened {
  const yt = parseHttps(it.youtube_url);
  const id = yt && YT_HOSTS.includes(yt.host) ? ytId(yt.href) : undefined;
  if (id) return { kind: 'youtube', id };
  const link = parseHttps(it.link_url);
  if (it.link_url && !link) return { kind: 'error', message: 'This content link is unavailable.' };
  if (link) {
    if (['drive.google.com', 'docs.google.com'].includes(link.host) && !link.path.includes('/folders/')) {
      if (link.host === 'docs.google.com' && /^\/(document|spreadsheets|presentation)\//.test(link.path)) return { kind: 'embed', url: link.href.replace(/\/(edit|view)[^]*$/, '/preview'), open: link.href };
      const d = driveId(link.href);
      if (d) return { kind: 'embed', url: `https://drive.google.com/file/d/${d}/preview`, open: link.href };
    }
    const office = ['1drv.ms', 'onedrive.live.com'].includes(link.host) || link.host.endsWith('.sharepoint.com');
    if (office && /embed|action=embedview/.test(link.href)) return { kind: 'embed', url: link.href, open: link.href };
    return { kind: 'external', url: link.href, note: office ? 'This file opens in OneDrive.' : 'This link opens in your browser.' };
  }
  if (it.file_path) {
    const ext = String(it.file_type || it.file_path.split('.').pop()).toLowerCase();
    const name = ((it.title || 'file').replace(/[\/\\\x00-\x1f]/g, '').trim() || 'file') + '.' + ext;
    return { kind: 'file', path: it.file_path, ext, name };
  }
  return { kind: 'none' };
}
export const hasContent = (it: MaterialLike) => !!(it.file_path || it.link_url || it.youtube_url);
export const MIME: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
export const isImage = (ext: string) => ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);
