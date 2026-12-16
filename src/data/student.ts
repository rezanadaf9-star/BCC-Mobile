// Student data access. Every query mirrors the website (js/pages/student-*.js) field for field; nothing is invented.
import { collectionGroup, getDocs, query as fsQuery, where as fsWhere } from '@react-native-firebase/firestore';
import type { Handles } from '../core/firebase';
import { istDayRange } from '../core/features';
import { bccDay } from '../lib/dates';
import { rows, one, where, orderBy, limit, type Row } from './db';

export interface Lecture { title: string; subject_id?: string; subject_name?: string; teacher_name?: string; class_no: number; created_at: string; scheduled_at?: string; live_status?: string; youtube_url?: string; link_url?: string; file_path?: string; file_type?: string; source_type?: string; downloadable?: boolean }
export interface Material { title: string; subject_id?: string; subject_name?: string; created_at: string; due_date?: string; instructions?: string; description?: string; file_path?: string; file_type?: string; link_url?: string; youtube_url?: string; source_type?: string; downloadable?: boolean }
export interface Quiz { title: string; class_no: number; subject_name?: string; quiz_type?: string; duration_minutes: number; start_at?: string; end_at?: string; is_active: boolean; created_at: string; language_mode?: string }
export interface Attempt { quiz_id: string; score: number; total_marks: number; student_id: string; id: string }
export interface Subject { name: string; class_no: number }

export const isRecorded = (l: Lecture) => l.live_status === 'recorded' || (!l.live_status && !l.scheduled_at);
export const subjects = (h: Handles, classNo: number) => rows<Subject>(h, 'subjects', where('class_no', '==', classNo), orderBy('name'));
export const subjectMap = (list: Row<Subject>[]) => new Map(list.map(s => [s.id, s.name]));

const dayWindow = (field: string) => { const [a, b] = istDayRange(); return [where(field, '>=', a), where(field, '<', b)] as const; };
export async function lecturesToday(h: Handles, classNo: number) {
  const [posted, timed] = await Promise.all([
    rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), ...dayWindow('created_at'), orderBy('created_at', 'desc')),
    rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), where('live_status', 'in', ['scheduled', 'live', 'ended']), ...dayWindow('scheduled_at'), orderBy('scheduled_at')),
  ]);
  return [...new Map([...posted.filter(isRecorded), ...timed].map(l => [l.id, l])).values()].sort((a, b) => (a.scheduled_at || a.created_at).localeCompare(b.scheduled_at || b.created_at));
}
export const lecturesUpcoming = (h: Handles, classNo: number) => rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), where('live_status', '==', 'scheduled'), where('scheduled_at', '>=', new Date().toISOString()), orderBy('scheduled_at'), limit(5));
export const lecturesLive = (h: Handles, classNo: number) => rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), where('live_status', '==', 'live'));
export const lecturesBySubject = (h: Handles, classNo: number, subjectId: string) => rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), where('subject_id', '==', subjectId), orderBy('created_at', 'desc'));
/** Missed = recorded lectures published before today (newest first). Shown separately from today's list, so nothing repeats. */
export async function lecturesMissed(h: Handles, classNo: number) {
  const [start] = istDayRange();
  const list = await rows<Lecture>(h, 'lectures', where('class_no', '==', classNo), where('created_at', '<', start), orderBy('created_at', 'desc'), limit(30));
  return list.filter(l => isRecorded(l) || l.live_status === 'ended');
}
export const lectureById = (h: Handles, id: string) => one<Lecture>(h, `lectures/${id}`);

export async function materialsToday(h: Handles, type: 'notes' | 'homework', classNo: number) {
  const up = await rows<Material>(h, type, where('class_no', '==', classNo), ...dayWindow('created_at'), orderBy('created_at', 'desc'));
  if (type === 'notes') return up;
  const due = await rows<Material>(h, type, where('class_no', '==', classNo), where('due_date', '==', bccDay())); // homework due today (confirmed rule: uploaded OR due today)
  return [...new Map([...up, ...due].map(m => [m.id, m])).values()];
}
export const materialsBySubject = (h: Handles, type: 'notes' | 'homework', classNo: number, subjectId: string) => rows<Material>(h, type, where('class_no', '==', classNo), where('subject_id', '==', subjectId), orderBy('created_at', 'desc'));

export const quizzesFor = (h: Handles, classNo: number) => rows<Quiz>(h, 'quizzes', where('class_no', '==', classNo), where('is_active', '==', true), orderBy('created_at', 'desc'));
export async function attemptsOf(h: Handles, uid: string) {
  const snap = await getDocs(fsQuery(collectionGroup(h.db, 'attempts'), fsWhere('student_id', '==', uid)));
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Attempt[];
}
export type QuizState = 'done' | 'soon' | 'ended' | 'open';
export const quizState = (q: Row<Quiz>, done: Record<string, Attempt>, now = Date.now()): QuizState =>
  done[q.id] ? 'done' : q.start_at && Date.parse(q.start_at) > now ? 'soon' : q.end_at && Date.parse(q.end_at) < now ? 'ended' : 'open';
export const quizLabel = (q: Quiz) => String(q.quiz_type || 'Quiz').replace(/[_-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export interface DashboardData { marks: null | { pct: number; rank: number; total_om: number; total_fm: number; exam_name: string }; subjects: { name: string; fm: number; om: number }[]; top: { name: string; pct: number; rank: number; photo_path: string | null }[]; class_size: number; attendance: any; today: string | null; notices: { title: string; headline?: string; accent?: string; publish_at: string }[] }
