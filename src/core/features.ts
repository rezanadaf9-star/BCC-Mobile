// Pure feature-access logic (mirrors js/core/permissions.js + flags.js + shell.js of the website). No Firebase imports: unit-testable.
export type Role = 'student' | 'teacher' | 'admin';
export type FeatureKey =
  | 'lectures' | 'notes' | 'homework' | 'marks' | 'attendance' | 'quizzes' | 'quiz_leaderboard' | 'results' | 'fees'
  | 'timetable' | 'answer_sheets' | 'announcements' | 'ptm' | 'ai_tutor' | 'ai_study_hub' | 'motivational' | 'alumni' | 'group_discussion';

export interface Access {
  /** keys enabled on classes/{n}.features */
  enabled: ReadonlySet<string>;
  /** app_settings/features.attendance_enabled */
  attendanceGlobal: boolean;
  /** super15_members/{uid}.is_active !== false */
  super15: boolean;
}

/** Hidden for everyone: Group Discussion is switched off on the website. AI Tutor is NOT here: it follows its ordinary class flag (confirmed decision). */
export const ALWAYS_HIDDEN: ReadonlySet<string> = new Set(['group_discussion']);

export function canUse(a: Access, key: FeatureKey | 'enotes' | 'super15' | 'profile' | 'settings'): boolean {
  if (key === 'profile' || key === 'settings' || key === 'enotes') return true; // no class switch on the website
  if (key === 'super15') return a.super15;
  if (ALWAYS_HIDDEN.has(key)) return false;
  if (key === 'attendance') return a.attendanceGlobal && a.enabled.has('attendance');
  return a.enabled.has(key);
}

/** Bottom-nav slot priority after Home and before More. */
export const NAV_PRIORITY: FeatureKey[] = ['lectures', 'homework', 'notes', 'quizzes', 'marks', 'attendance', 'fees', 'timetable'];

export function bottomNav(a: Access): FeatureKey[] {
  return NAV_PRIORITY.filter(k => canUse(a, k)).slice(0, 3);
}

/** Pull `features` map from a class document into a set of enabled keys. */
export const enabledFrom = (features: Record<string, unknown> | undefined): Set<string> =>
  new Set(Object.keys(features ?? {}).filter(k => (features as any)[k] === true));

/** Daily rail cards, only for permitted features, fixed order. */
export const dailyRail = (a: Access) =>
  (['lectures', 'homework', 'notes', 'quizzes'] as const).filter(k => canUse(a, k));

/** Student ID / teacher email -> Firebase email (website's loginEmail). */
export function loginEmail(portal: 'student' | 'teacher', id: string, domain = 'students.bcc-portal.invalid'): string {
  const x = id.trim();
  if (portal === 'teacher') {
    if (!x.includes('@')) throw new Error('Teachers sign in with their email address.');
    return x.toLowerCase();
  }
  return `${x.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@${domain}`;
}

/** Start/end (ISO UTC) of the current day in India time, like bccDayRange() on the website. */
export function istDayRange(now = Date.now()): [string, string] {
  const IST = 5.5 * 3600e3;
  const startLocal = Math.floor((now + IST) / 86400e3) * 86400e3;
  return [new Date(startLocal - IST).toISOString(), new Date(startLocal - IST + 86400e3).toISOString()];
}

/**
 * Student ID format used by the website (functions/lib/users.js createStudent):
 *   <yy of academic-session start><'BCC'><classCode><roll, 2+ digits>   e.g. 26BCC1001 = 2026, BCC, class 10, roll 01
 *   classCode = 2-digit class (01..12) or NU / LK / UK (Nursery / LKG / UKG).
 * Informational only. The website does not reject other shapes at login, so neither do we; the server decides.
 */
export interface ParsedStudentId { year: number; classNo: number; roll: number }
export function parseStudentId(id: string): ParsedStudentId | null {
  const m = /^(\d{2})BCC(\d{2}|NU|LK|UK)(\d{2,3})$/i.exec(id.trim());
  if (!m) return null;
  const code = m[2].toUpperCase();
  const classNo = code === 'NU' ? -3 : code === 'LK' ? -2 : code === 'UK' ? -1 : parseInt(code, 10);
  if (classNo > 12 || classNo === 0) return null;
  return { year: 2000 + parseInt(m[1], 10), classNo, roll: parseInt(m[3], 10) };
}

/** Homework shown in "Today": uploaded today OR due today (confirmed). Notes: uploaded today. Dates are ISO strings. */
export function isTodayHomework(h: { created_at?: string; due_date?: string }, now = Date.now()): boolean {
  const [a, b] = istDayRange(now);
  const up = !!h.created_at && h.created_at >= a && h.created_at < b;
  const due = !!h.due_date && (h.due_date.length === 10 ? h.due_date === new Date(now + 5.5 * 3600e3).toISOString().slice(0, 10) : h.due_date >= a && h.due_date < b);
  return up || due;
}
export const isTodayNote = (n: { created_at?: string }, now = Date.now()) => { const [a, b] = istDayRange(now); return !!n.created_at && n.created_at >= a && n.created_at < b; };

/** Quiz: same rule as the website (js/pages/quiz-player.js): leaving the app for more than this auto-submits. */
export const QUIZ_BACKGROUND_GRACE_MS = 20_000;
