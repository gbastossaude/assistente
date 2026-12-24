import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isCloudConfigured } from './config.ts';

let client: SupabaseClient | null = null;

/** Cliente Supabase com a chave PÚBLICA (anon). Nunca use a service_role no navegador. */
export function getSupabase(): SupabaseClient | null {
  if (!isCloudConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'craques-fc-auth' },
    });
  }
  return client;
}
