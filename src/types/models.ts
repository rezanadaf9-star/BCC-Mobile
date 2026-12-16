import type { Role } from '../core/features';
export interface Profile {
  id: string; role: Role; full_name: string; login_id: string; is_active: boolean; photo_path: string | null;
  student?: { class_no: number; roll_number?: string; status?: string; photo_path?: string | null };
  teacher?: { assignments?: { class_no: number; subject_id?: string; is_class_teacher?: boolean; can_declare_results?: boolean }[]; super15?: Record<string, boolean> };
}
export interface SavedAccount { id: string; role: Role; name: string; loginId: string; classNo: number | null; slot: string }
export interface RegisterSessionResult {
  customToken: string; sessionId: string; profile: any; replaced_sessions?: number; allowed_sessions?: number;
}
