// Single source for every student destination: label, icon, route and the access rule. Nav slots, the More drawer, the Learn/Connect
// menus and the route guard ALL read this, so a disabled feature disappears everywhere at once.
import type { Access, FeatureKey } from '../core/features';
import { canUse } from '../core/features';
import type { IconName } from '../ui/kit';

export type Gate = FeatureKey | 'enotes' | 'super15' | 'profile' | 'settings';
export interface Dest { id: string; label: string; icon: IconName; iconOn: IconName; route: string; gate: Gate; group: 'learn' | 'academic' | 'centre' | 'connect' | 'account'; hidden?: boolean }

export const DESTS: Dest[] = [
  { id: 'lectures', label: 'Lectures', icon: 'videocam-outline', iconOn: 'videocam', route: '/(student)/lectures', gate: 'lectures', group: 'learn' },
  { id: 'notes', label: 'Notes', icon: 'document-text-outline', iconOn: 'document-text', route: '/(student)/notes', gate: 'notes', group: 'learn' },
  { id: 'homework', label: 'Homework', icon: 'book-outline', iconOn: 'book', route: '/(student)/homework', gate: 'homework', group: 'learn' },
  { id: 'quizzes', label: 'Quizzes', icon: 'help-circle-outline', iconOn: 'help-circle', route: '/(student)/quizzes', gate: 'quizzes', group: 'learn' },
  { id: 'enotes', label: 'Study Notes', icon: 'reader-outline', iconOn: 'reader', route: '/(student)/enotes', gate: 'enotes', group: 'learn' },
  { id: 'leaderboard', label: 'Leaderboard', icon: 'trophy-outline', iconOn: 'trophy', route: '/(student)/marks?tab=exam', gate: 'marks', group: 'learn' },
  { id: 'quizlb', label: 'Quiz Leaderboard', icon: 'podium-outline', iconOn: 'podium', route: '/(student)/quiz-leaderboard', gate: 'quiz_leaderboard', group: 'learn' },
  { id: 'aihub', label: 'AI Study Hub', icon: 'sparkles-outline', iconOn: 'sparkles', route: '/(student)/ai-hub', gate: 'ai_study_hub', group: 'learn' },
  { id: 'marks', label: 'Marks', icon: 'stats-chart-outline', iconOn: 'stats-chart', route: '/(student)/marks', gate: 'marks', group: 'academic' },
  { id: 'attendance', label: 'Attendance', icon: 'calendar-outline', iconOn: 'calendar', route: '/(student)/attendance', gate: 'attendance', group: 'academic' },
  { id: 'timetable', label: 'Class Schedule', icon: 'time-outline', iconOn: 'time', route: '/(student)/timetable', gate: 'timetable', group: 'academic' },
  { id: 'answers', label: 'Answer Sheets', icon: 'create-outline', iconOn: 'create', route: '/(student)/answer-sheets', gate: 'answer_sheets', group: 'academic' },
  { id: 'results', label: 'Board Results', icon: 'ribbon-outline', iconOn: 'ribbon', route: '/(student)/board-results', gate: 'results', group: 'academic' },
  { id: 'classmates', label: 'Class Students', icon: 'people-outline', iconOn: 'people', route: '/(student)/class-students', gate: 'marks', group: 'academic', hidden: true },
  { id: 'fees', label: 'Fees & Payments', icon: 'wallet-outline', iconOn: 'wallet', route: '/(student)/fees', gate: 'fees', group: 'centre' },
  { id: 'announcements', label: 'Announcements', icon: 'megaphone-outline', iconOn: 'megaphone', route: '/(student)/announcements', gate: 'announcements', group: 'centre' },
  { id: 'alumni', label: 'Alumni Network', icon: 'school-outline', iconOn: 'school', route: '/(student)/alumni', gate: 'alumni', group: 'centre' },
  { id: 'ptm', label: 'PTM', icon: 'people-circle-outline', iconOn: 'people-circle', route: '/(student)/meetings?kind=ptm', gate: 'ptm', group: 'connect' },
  { id: 'motivational', label: 'Motivational Sessions', icon: 'bulb-outline', iconOn: 'bulb', route: '/(student)/meetings?kind=motivational', gate: 'motivational', group: 'connect' },
  { id: 'super15', label: 'Super 15', icon: 'flash-outline', iconOn: 'flash', route: '/(student)/super15', gate: 'super15', group: 'connect' },
  { id: 'aitutor', label: 'AI Tutor', icon: 'chatbubble-ellipses-outline', iconOn: 'chatbubble-ellipses', route: '/(student)/ai-tutor', gate: 'ai_tutor', group: 'connect' },
  { id: 'profile', label: 'Profile', icon: 'person-outline', iconOn: 'person', route: '/(student)/profile', gate: 'profile', group: 'account' },
  { id: 'settings', label: 'Settings', icon: 'settings-outline', iconOn: 'settings', route: '/(student)/settings', gate: 'settings', group: 'account' },
];
export const destById = (id: string) => DESTS.find(d => d.id === id)!;
export const allowed = (a: Access, d: Dest) => canUse(a, d.gate);
export const visible = (a: Access, group?: Dest['group']) => DESTS.filter(d => !d.hidden && (!group || d.group === group) && allowed(a, d));
/** Route segment -> destination (for the guard). */
export function destForPath(path: string): Dest | undefined {
  const seg = path.replace(/^\/+/, '').replace(/^\(student\)\/?/, '').split(/[/?]/)[0];
  const map: Record<string, string> = { lectures: 'lectures', notes: 'notes', homework: 'homework', quizzes: 'quizzes', enotes: 'enotes', 'quiz-leaderboard': 'quizlb', 'ai-hub': 'aihub', marks: 'marks', attendance: 'attendance', timetable: 'timetable', 'answer-sheets': 'answers', 'board-results': 'results', 'class-students': 'classmates', fees: 'fees', announcements: 'announcements', alumni: 'alumni', meetings: 'ptm', super15: 'super15', 'ai-tutor': 'aitutor' };
  return map[seg] ? destById(map[seg]) : undefined;
}
/** Bottom nav = Home + up to 3 permitted learning/academic slots + More (priority order lives in core/features NAV_PRIORITY). */
export const NAV_ID: Record<string, string> = { lectures: 'lectures', homework: 'homework', notes: 'notes', quizzes: 'quizzes', marks: 'marks', attendance: 'attendance', fees: 'fees', timetable: 'timetable' };
