/** Adaptador MatchDb sobre supabase-js com a chave service_role (só existe no servidor). */
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { rowToPlayer, type PlayerRow } from './domain/catalog/db-row.ts';
import { gameErrorFromMessage } from './domain/errors.ts';
import type { MatchDb } from './match-service.ts';

export function supabaseMatchDb(sb: SupabaseClient): MatchDb {
  const rpc = async <T>(fn: string, args: Record<string, unknown>): Promise<T> => {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw gameErrorFromMessage(error.message);
    return data as T;
  };
  return {
    gameState: (userId) => rpc('get_game_state_for', { p_user: userId }),
    async players() {
      const rows: PlayerRow[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('players').select('*').order('id').range(from, from + 999);
        if (error) throw gameErrorFromMessage(`ERRO_SERVIDOR: ${error.message}`);
        rows.push(...((data ?? []) as PlayerRow[]));
        if (!data || data.length < 1000) break;
      }
      return rows.map(rowToPlayer);
    },
    async opponentSnapshot(aiKey) {
      const { data, error } = await sb.from('clubs').select('ai_snapshot').eq('ai_key', aiKey).eq('is_ai', true).maybeSingle();
      if (error) throw gameErrorFromMessage(`ERRO_SERVIDOR: ${error.message}`);
      return (data?.ai_snapshot as never) ?? null;
    },
    matchStart: (userId, aiKey, mode, seed, input) => rpc('match_start', { p_user: userId, p_opponent_key: aiKey, p_mode: mode, p_seed: seed, p_input: input }),
    async match(matchId) {
      const { data, error } = await sb.from('matches').select('id, status, input, clubs!matches_club_id_fkey(owner_id)').eq('id', matchId).maybeSingle();
      if (error) throw gameErrorFromMessage(`ERRO_SERVIDOR: ${error.message}`);
      if (!data) return null;
      const club = data.clubs as unknown as { owner_id: string } | null;
      return { id: data.id as string, status: data.status as never, input: data.input as never, ownerId: club?.owner_id ?? '' };
    },
    finishMatch: (userId, matchId, result, decisions) => rpc('finish_match', { p_user: userId, p_match_id: matchId, p_result: result, p_decisions: decisions }),
  };
}
