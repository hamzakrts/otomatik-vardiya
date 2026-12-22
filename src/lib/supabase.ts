import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://nyixnkhbwjowajgrkfcc.supabase.co';

/** Strips quotes / brackets that sneak in when a value is pasted into a dashboard. */
function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["'`]+|["'`]+$/g, '').trim();
}

/**
 * Accepts a plain URL, or one pasted as a markdown link like "[https://x](https://x)".
 * Falls back to the project URL when nothing usable is found, so a bad value never blanks the page.
 */
function resolveSupabaseUrl(raw: string | undefined): string {
  const match = cleanEnv(raw).match(/https?:\/\/[^\s\[\]()"'`<>]+/i);
  if (!match) return DEFAULT_SUPABASE_URL;
  try {
    return new URL(match[0]).origin;
  } catch {
    return DEFAULT_SUPABASE_URL;
  }
}

const SUPABASE_URL = resolveSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const SUPABASE_ANON_KEY = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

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
