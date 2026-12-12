// App data: approved reports, missions, this device's own reports and the offline queue.
// A tiny store that React components read with useData().
import { useSyncExternalStore } from 'react';
import { supabase, photoUrl, PHOTO_BUCKET } from './supabase';
import { storage, deviceId } from './storage';
import type { Mission, QueuedReport, Report } from './types';

interface State {
  connected: boolean;
  online: boolean;
  loading: boolean;
  loadedAt: string | null;
  reports: Report[];
  missions: Mission[];
  /** Reports sent from this device that aren't approved (yet). */
  mine: Report[];
  queue: QueuedReport[];
  joined: string[];
  /** Public summary of tester feedback, when the backend is connected. */
  feedback: { responses: number; avg: number } | null;
}

const K = { cache: 'cache.v1', mine: 'mine.v1', queue: 'queue.v1', joined: 'joined.v1' };
const cached = storage.getJSON<{ reports: Report[]; missions: Mission[]; loadedAt: string | null }>(K.cache, {
  reports: [],
  missions: [],
  loadedAt: null,
});

let state: State = {
  connected: Boolean(supabase),
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  loading: false,
  ...cached,
  mine: storage.getJSON<Report[]>(K.mine, []),
  queue: storage.getJSON<QueuedReport[]>(K.queue, []),
  joined: storage.getJSON<string[]>(K.joined, []),
  feedback: null,
};

const listeners = new Set<() => void>();
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useData(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

// ---------- loading ----------
interface ReportRow {
  id: string;
  created_at: string;
  lat: number;
  lng: number;
  category: Report['category'];
  description: string;
  photo_path: string | null;
  cleanup_status: Report['cleanupStatus'];
}
interface MissionRow {
  id: string;
  title_en: string;
  title_ar: string;
  starts_at: string;
  lat: number;
  lng: number;
  meeting_point_en: string;
  meeting_point_ar: string;
  status: 'planned' | 'done';
  reports_cleared: number;
  after_photo_url: string | null;
}

let refreshing: Promise<void> | null = null;
export function refresh(): Promise<void> {
  if (!supabase || !state.online) return Promise.resolve();
  if (refreshing) return refreshing;
  set({ loading: true });
  refreshing = (async () => {
    try {
      const [r, m, c, fb] = await Promise.all([
        supabase.from('reports').select('id,created_at,lat,lng,category,description,photo_path,cleanup_status').order('created_at', { ascending: false }).limit(2000),
        supabase.from('missions').select('*').order('starts_at', { ascending: true }),
        supabase.rpc('mission_join_counts'),
        supabase.rpc('feedback_summary'),
      ]);
      const fbRow = (fb.data as { responses: number; avg_rating: number | null }[] | null)?.[0];
      const feedback = fbRow && Number(fbRow.responses) > 0 ? { responses: Number(fbRow.responses), avg: Number(fbRow.avg_rating) } : null;
      if (r.error || m.error) throw r.error ?? m.error;
      const counts = new Map<string, number>((c.data as { mission_id: string; joins: number }[] | null ?? []).map((x) => [x.mission_id, Number(x.joins)]));
      const reports: Report[] = (r.data as ReportRow[]).map((x) => ({
        id: x.id,
        createdAt: x.created_at,
        lat: x.lat,
        lng: x.lng,
        category: x.category,
        description: x.description,
        photoUrl: photoUrl(x.photo_path),
        cleanupStatus: x.cleanup_status,
      }));
      const missions: Mission[] = (m.data as MissionRow[]).map((x) => ({
        id: x.id,
        title: { en: x.title_en, ar: x.title_ar },
        startsAt: x.starts_at,
        lat: x.lat,
        lng: x.lng,
        meetingPoint: { en: x.meeting_point_en, ar: x.meeting_point_ar },
        status: x.status,
        reportsCleared: x.reports_cleared,
        afterPhotoUrl: x.after_photo_url,
        joins: counts.get(x.id) ?? 0,
      }));
      const approved = new Set(reports.map((x) => x.id));
      // Hide own reports once approved, and stop showing old ones that were never approved (hidden by a moderator).
      const queued = new Set(state.queue.map((x) => x.id));
      const cutoff = Date.now() - 14 * 86_400_000;
      const mine = state.mine.filter((x) => !approved.has(x.id) && (queued.has(x.id) || Date.parse(x.createdAt) > cutoff));
      const loadedAt = new Date().toISOString();
      storage.setJSON(K.cache, { reports, missions, loadedAt });
      storage.setJSON(K.mine, mine);
      set({ reports, missions, mine, loadedAt, feedback });
    } catch {
      /* keep the cached copy */
    } finally {
      set({ loading: false });
      refreshing = null;
    }
  })();
  return refreshing;
}

// ---------- submitting ----------
function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',');
  const mime = /data:(.*?);/.exec(head ?? '')?.[1] ?? 'image/jpeg';
  const bin = atob(b64 ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function send(q: QueuedReport): Promise<'sent' | 'retry' | 'drop'> {
  if (!supabase) return 'retry';
  let photo_path: string | null = null;
  if (q.photo) {
    photo_path = `reports/${q.id}.jpg`;
    const up = await supabase.storage.from(PHOTO_BUCKET).upload(photo_path, dataUrlToBlob(q.photo), { contentType: 'image/jpeg', upsert: false });
    if (up.error && !/exists|duplicate/i.test(up.error.message)) {
      if (/size|mime|policy/i.test(up.error.message)) photo_path = null; // photo rejected: send report without it
      else return 'retry';
    }
  }
  const { error } = await supabase.from('reports').insert({
    id: q.id,
    created_at: q.createdAt,
    lat: q.lat,
    lng: q.lng,
    category: q.category,
    description: q.description,
    photo_path,
  });
  if (!error || error.code === '23505') return 'sent'; // 23505 = already sent on an earlier try
  if (error.code === '23514' || error.code === '42501') return 'drop'; // rejected by a rule: retrying won't help
  return 'retry';
}

let flushing: Promise<void> | null = null;
/** Reports a database rule refused, so the form can say so instead of "sent". */
const dropped = new Set<string>();
export function flushQueue(): Promise<void> {
  if (!supabase || !state.online || !state.queue.length) return Promise.resolve();
  if (flushing) return flushing;
  flushing = (async () => {
    // Keep going until the queue is empty: reports added while a flush runs are sent in the same run.
    const tried = new Set<string>();
    for (;;) {
      const q = state.queue.find((x) => !tried.has(x.id));
      if (!q) break;
      tried.add(q.id);
      let result: 'sent' | 'retry' | 'drop';
      try {
        result = await send(q);
      } catch {
        result = 'retry';
      }
      if (result === 'retry') break; // network or server trouble: try again later
      const queue = state.queue.filter((x) => x.id !== q.id);
      storage.setJSON(K.queue, queue);
      if (result === 'drop') {
        dropped.add(q.id);
        // Rejected by a database rule (for example outside Al Dhafra): stop showing it as waiting.
        const mine = state.mine.filter((x) => x.id !== q.id);
        storage.setJSON(K.mine, mine.map((m) => ({ ...m, photoUrl: null })));
        set({ queue, mine });
      } else {
        set({ queue });
      }
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export type SubmitResult = 'sent' | 'queued' | 'local' | 'rejected';

export async function submitReport(q: QueuedReport): Promise<SubmitResult> {
  const queue = [...state.queue, q];
  if (!storage.setJSON(K.queue, queue)) {
    // Storage full (usually photos waiting to be sent): keep every report, drop the waiting photos.
    storage.setJSON(K.queue, queue.map((x) => ({ ...x, photo: null })));
  }
  const mineItem: Report = { ...q, photoUrl: q.photo, cleanupStatus: 'open', pending: true };
  const mine = [...state.mine, mineItem];
  storage.setJSON(K.mine, mine.map((m) => ({ ...m, photoUrl: null }))); // don't keep photos twice
  set({ queue, mine });

  if (!supabase) return 'local';
  if (!state.online) return 'queued';
  await flushQueue();
  if (dropped.delete(q.id)) return 'rejected';
  return state.queue.some((x) => x.id === q.id) ? 'queued' : 'sent';
}

// ---------- joining a mission ----------
export async function joinMission(id: string): Promise<boolean> {
  if (!supabase || !state.online) return false;
  const { error } = await supabase.from('mission_joins').insert({ mission_id: id, device_id: deviceId() });
  if (error && error.code !== '23505') return false;
  const joined = [...new Set([...state.joined, id])];
  storage.setJSON(K.joined, joined);
  set({
    joined,
    missions: state.missions.map((m) => (m.id === id && !error ? { ...m, joins: m.joins + 1 } : m)),
  });
  return true;
}

// ---------- feedback ----------
export interface Feedback {
  role: 'farmer' | 'resident' | 'visitor' | 'other';
  rating: number;
  best: 'farm' | 'report' | 'cleanups' | 'guide' | null;
  willChange: 'yes' | 'maybe' | 'no' | null;
  comment: string;
  lang: 'en' | 'ar';
}

export type FeedbackResult = 'sent' | 'already' | 'busy' | 'fail' | 'local';

export async function sendFeedback(fb: Feedback): Promise<FeedbackResult> {
  if (!supabase) return 'local';
  const { error } = await supabase.from('feedback').insert({
    device_id: deviceId(), // one response per phone (random id, not linked to a person)
    role: fb.role,
    rating: fb.rating,
    best: fb.best,
    will_change: fb.willChange,
    comment: fb.comment.trim().slice(0, 500),
    lang: fb.lang,
  });
  if (error?.code === '23505') return 'already'; // this phone already sent feedback
  if (error?.code === '23514') return 'busy'; // hourly limit for everyone reached
  if (error) return 'fail';
  void refresh();
  return 'sent';
}

// ---------- connectivity ----------
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    set({ online: true });
    void flushQueue().then(refresh);
  });
  window.addEventListener('offline', () => set({ online: false }));
  // A send that failed while online (server busy, weak signal) is tried again every minute and on return to the app.
  window.setInterval(() => void flushQueue(), 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flushQueue();
  });
}
