/** POST { matchId, decisions } → { state, result, coins } (resultado recalculado no servidor) */
import { serve } from '../_shared/http.ts';
import { finishMatch } from '../_shared/match-service.ts';
import { supabaseMatchDb } from '../_shared/supabase-db.ts';

Deno.serve(serve((userId, body, sb) => finishMatch(supabaseMatchDb(sb), userId, body)));
