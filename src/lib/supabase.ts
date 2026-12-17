import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://cicktqzrynnjxmeofolx.supabase.co';

const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && publishableKey);

// Create a single reusable Supabase client.
// When VITE_SUPABASE_PUBLISHABLE_KEY is not yet supplied in the environment,
// we pass a placeholder format so createClient doesn't throw at module boot,
// while guarding all queries cleanly via isSupabaseConfigured checks.
export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  publishableKey || 'sb_publishable_unconfigured_placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export function assertSupabaseConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase publishable key is not configured. Set VITE_SUPABASE_PUBLISHABLE_KEY in your environment variables.'
    );
  }
}
