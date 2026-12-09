
/**
 * Yohai Is a Dev
 * Supabase Client
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_CONFIG } from '../config.js';

const { SUPABASE_URL, SUPABASE_ANON_KEY } = SUPABASE_CONFIG;

export const isSupabaseConfigured =
  typeof SUPABASE_URL === 'string' &&
  SUPABASE_URL.startsWith('https://') &&
  typeof SUPABASE_ANON_KEY === 'string' &&
  SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE');

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

/**
 * Returns the Supabase client.
 * Shows a clear error if the configuration is incomplete.
 */
export function getSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Check the URL and publishable key in config.js.'
    );
  }

  return supabase;
}

/**
 * Checks whether Supabase is ready to use.
 */
export function checkSupabaseConnection() {
  if (!isSupabaseConfigured) {
    console.warn(
      '[Yohai Is a Dev] Supabase configuration is missing. Check config.js.'
    );
    return false;
  }

  return true;
}
