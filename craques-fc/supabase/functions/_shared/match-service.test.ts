/**
 * Teste de integração das Edge Functions de partida contra o Postgres de teste
 * (rodado por scripts/test-db.sh quando o Deno está instalado).
 */
import { assert, assertEquals, assertRejects } from 'jsr:@std/assert@1';
import pg from 'npm:pg@8';
import { rowToPlayer } from './domain/catalog/db-row.ts';
import { simulateMatch } from './domain/match/engine.ts';
import { finishMatch, startMatch, type MatchDb } from './match-service.ts';

const url = Deno.env.get('DATABASE_URL');
const pool = new pg.Pool({ connectionString: url, max: 2 });

const q = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows;

/** Mesmo contrato do adaptador supabase-js, com SQL direto (papel equivalente ao service_role). */
const db: MatchDb = {
  gameState: async (u) => (await q('select craques.get_game_state_for($1) v', [u]))[0].v,
  players: async () => (await q('select * from craques.players order by id')).map(rowToPlayer),
  opponentSnapshot: async (k) => (await q('select ai_snapshot from craques.clubs where ai_key = $1 and is_ai', [k]))[0]?.ai_snapshot ?? null,
  matchStart: async (u, k, mode, seed, input) => (await q('select craques.match_start($1, $2, $3, $4, $5) v', [u, k, mode, seed, JSON.stringify(input)]))[0].v,
  match: async (id) => {
    const r = (await q('select m.id, m.status, m.input, c.owner_id from craques.matches m join craques.clubs c on c.id = m.club_id where m.id = $1', [id]))[0];
    return r ? { id: r.id, status: r.status, input: r.input, ownerId: r.owner_id } : null;
  },
  finishMatch: async (u, id, result, decisions) => (await q('select craques.finish_match($1, $2, $3, $4) v', [u, id, JSON.stringify(result), JSON.stringify(decisions)]))[0].v,
};

async function newClub(): Promise<string> {
  const uid = crypto.randomUUID();
  await q('insert into auth.users (id, email) values ($1, $2)', [uid, `${uid.slice(0, 6)}@edge.local`]);
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid })]);
    await c.query('set local role authenticated');
    await c.query(`select craques.create_club('Bia', 'Bia FC', 'BIA', '#0a1530', '#d4a017', 'escudo', 'estrela', 'v1')`);
    await c.query('commit');
  } finally {
    c.release();
  }
  return uid;
}

Deno.test({
  name: 'partida: servidor monta os times, guarda o seed e recalcula o resultado',
  sanitizeResources: false,
  sanitizeOps: false,
  async fn() {
    const uid = await newClub();
    const before = await db.gameState(uid);
    const started = await startMatch(db, uid, { opponentId: 'vila-feliz', mode: 'interativo' }, 424242);
    assertEquals(started.input.seed, 424242);
    assertEquals(started.input.home.starters.length, 11);
    assertEquals(started.opponent.id, 'vila-feliz');

    // substituição aos 60' (decisão do jogador)
    const outId = started.input.home.starters[10]!.cardId;
    const inId = started.input.home.bench[0]!.cardId;
    const decisions = [{ minute: 60, type: 'sub' as const, outCardId: outId, inCardId: inId }];
    const fin = await finishMatch(db, uid, { matchId: started.matchId, decisions });
    const expected = simulateMatch(started.input, decisions);
    assertEquals(fin.result.homeGoals, expected.homeGoals);
    assertEquals(fin.result.awayGoals, expected.awayGoals);
    assertEquals(fin.state.wallet.balance, before!.wallet.balance + fin.coins);
    assert(fin.state.matches[0]!.validated);
  },
});

Deno.test({
  name: 'partida: decisões inválidas, partida de outro clube e repetição são rejeitadas',
  sanitizeResources: false,
  sanitizeOps: false,
  async fn() {
    const a = await newClub();
    const b = await newClub();
    const s = await startMatch(db, a, { opponentId: 'amigos-bola', mode: 'auto' });
    await assertRejects(() => finishMatch(db, a, { matchId: s.matchId, decisions: [{ minute: 95, type: 'strategy', strategy: 'ataque' }] }), Error, 'inválida');
    await assertRejects(() => finishMatch(db, b, { matchId: s.matchId, decisions: [] }), Error, 'Partida não encontrada');
    await finishMatch(db, a, { matchId: s.matchId, decisions: [] });
    await assertRejects(() => finishMatch(db, a, { matchId: s.matchId, decisions: [] }), Error, 'não está em andamento');
    await assertRejects(() => startMatch(db, a, { opponentId: 'nao-existe', mode: 'auto' }), Error, 'Adversário não encontrado');
    await pool.end();
  },
});
