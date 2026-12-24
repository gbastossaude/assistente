/** POST { opponentId, mode } → { matchId, input, opponent } */
import { serve } from '../_shared/http.ts';
import { startMatch } from '../_shared/match-service.ts';
import { supabaseMatchDb } from '../_shared/supabase-db.ts';

Deno.serve(serve((userId, body, sb) => startMatch(supabaseMatchDb(sb), userId, body)));
