// Staff (teacher + admin) data access, same queries as js/data/people.js on the website. Server rules enforce what a teacher may read/write.
import { getCountFromServer, collection, query as fsQuery, where as fsWhere } from '@react-native-firebase/firestore';
import type { Handles } from '../core/firebase';
import type { Profile } from '../types/models';
import { rows, where, orderBy, limit, type Row } from './db';

export interface ClassInfo { class_no: number; label: string; sort_order: number; students: number; is_active?: boolean; features?: Record<string, boolean> }
export async function myClasses(h: Handles, me: Profile): Promise<ClassInfo[]> {
  let cls = await rows<any>(h, 'classes', where('is_active', '==', true), orderBy('sort_order'));
  if (me.role === 'teacher') { const mine = new Set((me.teacher?.assignments ?? []).map(a => a.class_no)); cls = cls.filter(c => mine.has(c.class_no)); }
  const counts = await Promise.all(cls.map(c => getCountFromServer(fsQuery(collection(h.db, 'users'), fsWhere('role', '==', 'student'), fsWhere('student.class_no', '==', c.class_no), fsWhere('student.status', '==', 'active'))).then(s => s.data().count).catch(() => 0)));
  return cls.map((c, i) => ({ class_no: c.class_no, label: c.label, sort_order: c.sort_order, students: counts[i] }));
}
export const allClasses = (h: Handles) => rows<any>(h, 'classes', orderBy('sort_order'));
export interface StudentRow { id: string; name: string; roll: string; photo_path: string | null; status: string; login_id: string; phone?: string; father?: string; admission_no?: string }
export async function studentsOf(h: Handles, classNo: number, status: string | null = 'active'): Promise<StudentRow[]> {
  const c = [where('role', '==', 'student'), where('student.class_no', '==', classNo), ...(status ? [where('student.status', '==', status)] : []), orderBy('student.roll_number'), limit(400)] as const;
  const r = await rows<any>(h, 'users', ...c);
  return r.map(d => ({ id: d.id, name: d.full_name, roll: String(d.student?.roll_number ?? ''), photo_path: d.photo_path ?? null, status: d.student?.status ?? '', login_id: d.login_id, phone: d.student?.phone, father: d.student?.father_name, admission_no: d.student?.admission_no }));
}
export const subjectsOf = (h: Handles, classNo: number) => rows<{ name: string }>(h, 'subjects', where('class_no', '==', classNo), orderBy('name'));
export const teachersAll = (h: Handles) => rows<any>(h, 'users', where('role', '==', 'teacher'), orderBy('full_name'));
export type { Row };
export const FEATURES: { key: string; label: string; hint?: string }[] = [
  { key: 'lectures', label: 'Lectures' }, { key: 'notes', label: 'Notes' }, { key: 'homework', label: 'Homework' }, { key: 'quizzes', label: 'Quizzes' },
  { key: 'quiz_leaderboard', label: 'Quiz leaderboard' }, { key: 'marks', label: 'Marks & leaderboard' }, { key: 'results', label: 'Board results' },
  { key: 'attendance', label: 'Attendance' }, { key: 'fees', label: 'Fees' }, { key: 'timetable', label: 'Class schedule' }, { key: 'answer_sheets', label: 'Answer sheets' },
  { key: 'announcements', label: 'Announcements' }, { key: 'alumni', label: 'Alumni' }, { key: 'ptm', label: 'PTM' }, { key: 'motivational', label: 'Motivational sessions' },
  { key: 'ai_study_hub', label: 'AI Study Hub' }, { key: 'ai_tutor', label: 'AI Tutor' }, { key: 'group_discussion', label: 'Group discussion', hint: 'Switched off on the website' },
];
