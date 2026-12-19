import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = __SUPABASE_URL__.trim();
const anonKey = __SUPABASE_ANON_KEY__.trim();

export const isSupabaseConfigured = Boolean(url && anonKey && /^https?:\/\//.test(url));

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;
