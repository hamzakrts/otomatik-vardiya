import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://nyixnkhbwjowajgrkfcc.supabase.co';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/** False when VITE_SUPABASE_ANON_KEY is missing from the build environment. */
export const isSupabaseConfigured = SUPABASE_ANON_KEY.length > 0;

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  // createClient throws on an empty key; the app shows a config screen instead of using it.
  SUPABASE_ANON_KEY || 'missing-anon-key',
  {
    auth: { persistSession: false, autoRefreshToken: false },
  }
);
