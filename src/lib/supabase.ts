import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/**
 * Null when the backend isn't configured: the app then runs in on-device demo mode.
 * Sessions are kept so moderators stay signed in; the public never signs in, so they have none.
 */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: true } }) : null;

export const PHOTO_BUCKET = 'report-photos';

export function photoUrl(path: string | null | undefined): string | null {
  if (!supabase || !path) return null;
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
