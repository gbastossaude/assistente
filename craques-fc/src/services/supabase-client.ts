import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isCloudConfigured } from './config.ts';

/** Schema próprio do jogo no Postgres: convive com outros sistemas no mesmo projeto. */
export const GAME_SCHEMA = 'craques';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GameClient = SupabaseClient<any, any, any>;

let client: GameClient | null = null;

/** Cliente Supabase com a chave PÚBLICA (anon). Nunca use a service_role no navegador. */
export function getSupabase(): GameClient | null {
  if (!isCloudConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      db: { schema: GAME_SCHEMA },
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'craques-fc-auth' },
    });
  }
  return client;
}
