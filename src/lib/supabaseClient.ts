import { createClient } from '@supabase/supabase-js';

const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const rawUrl = (metaEnv.VITE_SUPABASE_URL || '').trim();
const rawAnonKey = (metaEnv.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    !rawUrl.includes('demo') &&
    !rawUrl.includes('your-project-id') &&
    !rawAnonKey.includes('demo-anon-key') &&
    !rawAnonKey.includes('your-supabase')
);

const supabaseUrl = rawUrl || 'https://placeholder.supabase.co';
const supabaseAnonKey = rawAnonKey || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
