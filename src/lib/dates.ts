// All BCC dates are India time (UTC+5:30), same as the website's fmtIST / bccDay helpers.
const IST = 5.5 * 3600e3;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n: number) => String(n).padStart(2, '0');
const parts = (iso: string) => { const t = Date.parse(iso); if (!Number.isFinite(t)) return null; const d = new Date(t + IST); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), dow: d.getUTCDay() }; };
export const fmtDate = (iso?: string | null) => { const x = iso && parts(iso); return x ? `${p2(x.d)}-${MON[x.m]}-${x.y}` : ''; };
export const fmtTime = (iso?: string | null) => { const x = iso && parts(iso); if (!x) return ''; const h12 = x.h % 12 || 12; return `${h12}:${p2(x.mi)} ${x.h < 12 ? 'am' : 'pm'}`; };
export const fmtIST = (iso?: string | null) => (iso && parts(iso) ? `${fmtDate(iso)}, ${fmtTime(iso)}` : '');
export const bccDay = (now = Date.now()) => new Date(now + IST).toISOString().slice(0, 10);
export const monthKey = (now = Date.now()) => bccDay(now).slice(0, 7);
export const dayName = (i: number) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i];
export function relDate(iso?: string | null, now = Date.now()) {
  if (!iso) return '';
  const a = bccDay(Date.parse(iso)), t = bccDay(now), y = bccDay(now - 864e5);
  return a === t ? 'Today' : a === y ? 'Yesterday' : fmtDate(iso);
}
export const initials = (name?: string) => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?';
export const inr = (n: number) => '₹' + (Math.round(Number(n) * 100) / 100).toLocaleString('en-IN');
export const num = (v: unknown) => Math.round(Number(v) * 100) / 100;
export function monthLabel(ym: string) { const [y, m] = ym.split('-').map(Number); return `${MON[(m || 1) - 1]} ${y}`; }
export function shiftMonth(ym: string, delta: number) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + delta, 1)); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}`; }
