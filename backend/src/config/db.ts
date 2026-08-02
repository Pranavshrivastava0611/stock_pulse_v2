import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import type { Database } from '../types/database';

let supabase: SupabaseClient<Database>;

/**
 * Initialize and return the Supabase client.
 * Uses the service role key for backend operations (bypasses RLS).
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[db] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
      process.exit(1);
    }

    supabase = createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log(`[db] Supabase client initialized for ${env.SUPABASE_URL}`);
  }

  return supabase;
}
