// Moderator actions. They only work for signed-in users listed in public.moderators:
// the database rules (supabase/migrations/0003_moderators.sql) enforce that, not this file.
import type { Session } from '@supabase/supabase-js';
import { supabase, photoUrl } from './supabase';
import type { Category } from './types';

export interface AdminReport {
  id: string;
  createdAt: string;
  lat: number;
  lng: number;
  category: Category;
  description: string;
  photoUrl: string | null;
  status: 'pending' | 'approved' | 'hidden';
  cleanupStatus: 'open' | 'planned' | 'done';
}

export interface AdminMission {
  id: string;
  titleEn: string;
  titleAr: string;
  startsAt: string;
  lat: number;
  lng: number;
  meetingPointEn: string;
  meetingPointAr: string;
  status: 'planned' | 'done' | 'cancelled';
  reportsCleared: number;
}

export interface FeedbackRow {
  id: string;
  created_at: string;
  role: string;
  rating: number;
  best: string | null;
  will_change: string | null;
  comment: string;
  lang: string;
  hidden: boolean;
}

/** Hide junk feedback from the public count (or show it again). */
export async function setFeedbackHidden(id: string, hidden: boolean): Promise<boolean> {
  const { error } = await need().from('feedback').update({ hidden }).eq('id', id);
  return !error;
}

function need() {
  if (!supabase) throw new Error('not-connected');
  return supabase;
}

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  return (await supabase.auth.getSession()).data.session;
}

export function onAuthChange(cb: (s: Session | null) => void): () => void {
  if (!supabase) return () => undefined;
  const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<boolean> {
  const { error } = await need().auth.signInWithPassword({ email: email.trim(), password });
  return !error;
}

export async function signOut(): Promise<void> {
  await need().auth.signOut();
}

export async function isModerator(): Promise<boolean> {
  const { data, error } = await need().rpc('is_moderator');
  return !error && data === true;
}

export async function listReports(): Promise<AdminReport[]> {
  const cols = 'id,created_at,lat,lng,category,description,photo_path,status,cleanup_status';
  // Every pending report (so none drop out of the review queue), plus the latest 500 reviewed ones.
  const [pending, reviewed] = await Promise.all([
    need().from('reports').select(cols).eq('status', 'pending').order('created_at', { ascending: false }).limit(5000),
    need().from('reports').select(cols).neq('status', 'pending').order('created_at', { ascending: false }).limit(500),
  ]);
  if (pending.error) throw pending.error;
  if (reviewed.error) throw reviewed.error;
  const data = [...(pending.data ?? []), ...(reviewed.data ?? [])];
  return data.map((r) => ({
    id: r.id as string,
    createdAt: r.created_at as string,
    lat: r.lat as number,
    lng: r.lng as number,
    category: r.category as Category,
    description: r.description as string,
    photoUrl: photoUrl(r.photo_path as string | null),
    status: r.status as AdminReport['status'],
    cleanupStatus: r.cleanup_status as AdminReport['cleanupStatus'],
  }));
}

export async function reviewReport(id: string, status: 'approved' | 'hidden'): Promise<boolean> {
  const { error } = await need().from('reports').update({ status, reviewed_at: new Date().toISOString() }).eq('id', id);
  return !error;
}

export async function setCleanup(id: string, cleanupStatus: AdminReport['cleanupStatus']): Promise<boolean> {
  const { error } = await need().from('reports').update({ cleanup_status: cleanupStatus }).eq('id', id);
  return !error;
}

export async function listMissions(): Promise<AdminMission[]> {
  const { data, error } = await need().from('missions').select('*').order('starts_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((m) => ({
    id: m.id as string,
    titleEn: m.title_en as string,
    titleAr: m.title_ar as string,
    startsAt: m.starts_at as string,
    lat: m.lat as number,
    lng: m.lng as number,
    meetingPointEn: m.meeting_point_en as string,
    meetingPointAr: m.meeting_point_ar as string,
    status: m.status as AdminMission['status'],
    reportsCleared: m.reports_cleared as number,
  }));
}

export async function createMission(m: Omit<AdminMission, 'id' | 'status' | 'reportsCleared'>): Promise<boolean> {
  const { error } = await need().from('missions').insert({
    title_en: m.titleEn.trim(),
    title_ar: m.titleAr.trim(),
    starts_at: m.startsAt,
    lat: m.lat,
    lng: m.lng,
    meeting_point_en: m.meetingPointEn.trim(),
    meeting_point_ar: m.meetingPointAr.trim(),
  });
  return !error;
}

export async function updateMission(id: string, patch: { status?: AdminMission['status']; reportsCleared?: number }): Promise<boolean> {
  const { error } = await need()
    .from('missions')
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.reportsCleared != null ? { reports_cleared: patch.reportsCleared } : {}),
    })
    .eq('id', id);
  return !error;
}

export async function listFeedback(): Promise<FeedbackRow[]> {
  const { data, error } = await need().from('feedback').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return (data ?? []) as FeedbackRow[];
}

/** CSV for the proof section of the submission. Quotes every field; safe for Excel and Google Sheets. */
export function feedbackCsv(rows: FeedbackRow[]): string {
  const cols: (keyof FeedbackRow)[] = ['created_at', 'role', 'rating', 'best', 'will_change', 'comment', 'lang', 'hidden'];
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  // A leading apostrophe stops spreadsheet apps treating a comment like "=..." as a formula.
  const safe = (v: unknown) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
  return [cols.join(','), ...rows.map((r) => cols.map((c) => q(safe(r[c]))).join(','))].join('\n');
}
