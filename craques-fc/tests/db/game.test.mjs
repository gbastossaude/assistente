/**
 * Testes do backend (Postgres): regras de negócio, segurança (RLS/privilégios), ledger,
 * partidas, quiz, responsável e LGPD. Rodam contra um banco com as migrations + seed reais.
 *
 *   npm run test:db
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { QUIZ_RULES } from '../../src/domain/quiz/quiz.ts';
import { sellPrice } from '../../src/domain/economy.ts';
import { DAILY_MISSIONS, ACHIEVEMENTS } from '../../src/domain/progression.ts';
import { QUIZ_QUESTIONS } from '../../src/domain/quiz/bank.ts';
import { demoCatalog } from '../../src/domain/catalog/index.ts';
import { listOpponents, opponentSnapshot } from '../../src/domain/opponents.ts';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });

/** Executa SQL como usuário logado (role authenticated + JWT com sub). */
async function asUser(uid, sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
    await c.query('set local role authenticated');
    const r = await c.query(sql, params);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

async function asService(sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query('set local role service_role');
    const r = await c.query(sql, params);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

const admin = (sql, params = []) => pool.query(sql, params);
const rpc = async (uid, fn, args = [], casts = []) => {
  const ph = args.map((_, i) => `$${i + 1}${casts[i] ? `::${casts[i]}` : ''}`).join(', ');
  const r = await asUser(uid, `select craques.${fn}(${ph}) as v`, args);
  return r.rows[0].v;
};
const code = (re) => (e) => {
  assert.match(e.message, re);
  return true;
};

/** Login criado pelo cadastro do jogo (app=craques-fc) ou por outro sistema do mesmo projeto. */
async function newUser(app = 'craques-fc') {
  const uid = randomUUID();
  await admin(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [uid, `${uid.slice(0, 8)}@teste.local`, { app }]);
  return uid;
}

async function newClub(uid) {
  return rpc(uid, 'create_club', ['Joãozinho', 'Craques da Rua', 'CDR', '#0a1530', '#d4a017', 'escudo', 'estrela', '2026-12-v1']);
}

async function cheapestMarket(exclude = []) {
  const r = await admin(`select id, market_value from craques.players where category = 'atual' and not (id = any($1)) order by market_value, id limit 1`, [exclude]);
  return r.rows[0];
}

after(() => pool.end());

describe('criação do clube', () => {
  let uid;
  let state;
  before(async () => {
    uid = await newUser();
    state = await newClub(uid);
  });

  test('perfil do jogo é criado sob demanda (sem gatilho em auth.users)', async () => {
    const r = await admin('select count(*)::int n from craques.profiles where id = $1', [uid]);
    assert.equal(r.rows[0].n, 1);
  });

  test('começa com 20.000 moedas, 18 jogadores, 11 titulares, reservas e pacote de boas-vindas', () => {
    assert.equal(state.wallet.balance, 20000);
    assert.equal(state.cards.length, 18);
    assert.equal(state.lineup.starters.filter(Boolean).length, 11);
    assert.ok(state.lineup.bench.length > 0 && state.lineup.bench.length <= 7);
    assert.equal(state.packs.length, 1);
    assert.equal(state.packs[0].type, 'prata');
    assert.equal(state.wallet.ledger.length, 1);
    assert.equal(state.wallet.ledger[0].kind, 'inicial');
    assert.ok(state.lineup.captainId);
  });

  test('missões do dia incluem todas as do app', () => {
    assert.deepEqual(state.missions.map((m) => m.missionId).sort(), DAILY_MISSIONS.map((m) => m.id).sort());
  });

  test('não cria um segundo clube', async () => {
    await assert.rejects(newClub(uid), code(/REQUISICAO_DUPLICADA/));
  });

  test('sem login não cria clube', async () => {
    await assert.rejects(
      asUser(null, `select craques.create_club('Ana','Time Bom','TB','#000000','#ffffff','escudo','estrela','v1')`),
      code(/NAO_AUTENTICADO/),
    );
  });
});

describe('mercado e saldo', () => {
  let uid;
  before(async () => {
    uid = await newUser();
    await newClub(uid);
  });

  test('comprar desconta o valor, cria a carta e registra no ledger', async () => {
    const p = await cheapestMarket();
    const s = await rpc(uid, 'market_buy', [p.id, randomUUID()]);
    assert.equal(s.wallet.balance, 20000 - p.market_value);
    assert.equal(s.cards.length, 19);
    assert.ok(s.cards.some((c) => c.playerId === p.id && c.pricePaid === p.market_value));
    assert.equal(s.wallet.ledger.at(-1).amount, -p.market_value);
    assert.equal(s.wallet.ledger.at(-1).balanceAfter, s.wallet.balance);
  });

  test('mesma requisição duas vezes não cobra duas vezes (idempotência)', async () => {
    const p = await cheapestMarket([(await cheapestMarket()).id]);
    const req = randomUUID();
    const s1 = await rpc(uid, 'market_buy', [p.id, req]);
    await assert.rejects(rpc(uid, 'market_buy', [p.id, req]), code(/REQUISICAO_DUPLICADA/));
    const s2 = await rpc(uid, 'get_game_state');
    assert.equal(s2.wallet.balance, s1.wallet.balance);
  });

  test('não compra jogador repetido', async () => {
    const p = await cheapestMarket();
    await assert.rejects(rpc(uid, 'market_buy', [p.id, randomUUID()]), code(/JOGADOR_JA_NO_ELENCO/));
  });

  test('não compra jogador da academia nem inexistente', async () => {
    await assert.rejects(rpc(uid, 'market_buy', ['acad-01', randomUUID()]), code(/INDISPONIVEL_NO_MERCADO/));
    await assert.rejects(rpc(uid, 'market_buy', ['nao-existe', randomUUID()]), code(/JOGADOR_INEXISTENTE/));
  });

  test('saldo nunca fica negativo', async () => {
    const r = await admin(`select id from craques.players where category = 'atual' order by market_value desc limit 1`);
    await assert.rejects(rpc(uid, 'market_buy', [r.rows[0].id, randomUUID()]), code(/SALDO_INSUFICIENTE/));
    const s = await rpc(uid, 'get_game_state');
    assert.ok(s.wallet.balance >= 0);
  });

  test('vender titular é bloqueado; vender reserva credita o preço de venda (igual ao app)', async () => {
    const s = await rpc(uid, 'get_game_state');
    await assert.rejects(rpc(uid, 'market_sell', [s.lineup.starters[0], randomUUID()]), code(/CARTA_NA_ESCALACAO/));
    const benchCard = s.cards.find((c) => c.id === s.lineup.bench[0]);
    const pl = (await admin('select market_value from craques.players where id = $1', [benchCard.playerId])).rows[0];
    const after = await rpc(uid, 'market_sell', [benchCard.id, randomUUID()]);
    assert.equal(after.wallet.balance, s.wallet.balance + sellPrice(pl.market_value, benchCard.level));
    assert.ok(!after.cards.some((c) => c.id === benchCard.id));
    assert.ok(!after.lineup.bench.includes(benchCard.id));
  });

  test('não vende carta inexistente ou de outro clube', async () => {
    const other = await newUser();
    const os = await newClub(other);
    await assert.rejects(rpc(uid, 'market_sell', [os.lineup.bench[0], randomUUID()]), code(/CARTA_INEXISTENTE/));
    await assert.rejects(rpc(uid, 'market_sell', [randomUUID(), randomUUID()]), code(/CARTA_INEXISTENTE/));
  });

  test('ledger fecha com o saldo e a sequência é contínua', async () => {
    const r = await admin(
      `select w.balance, (select sum(amount) from craques.transactions t where t.club_id = w.club_id) total,
              (select array_agg(seq order by seq) from craques.transactions t where t.club_id = w.club_id) seqs
         from craques.wallets w join craques.clubs c on c.id = w.club_id where c.owner_id = $1`,
      [uid],
    );
    const row = r.rows[0];
    assert.equal(Number(row.total), Number(row.balance));
    row.seqs.forEach((s, i) => assert.equal(Number(s), i + 1));
  });
});

describe('segurança: o app não consegue mexer direto nas tabelas', () => {
  let uid;
  let other;
  before(async () => {
    uid = await newUser();
    other = await newUser();
    await newClub(uid);
    await newClub(other);
  });

  test('não altera saldo pelo navegador', async () => {
    await assert.rejects(asUser(uid, `update craques.wallets set balance = 999999`), code(/permission denied/));
  });

  test('não cria cartas nem lançamentos direto', async () => {
    await assert.rejects(asUser(uid, `insert into craques.player_cards (club_id, player_id, origin) select id, 'lenda-01', 'pacote' from craques.clubs limit 1`), code(/permission denied/));
    await assert.rejects(asUser(uid, `insert into craques.transactions (club_id, seq, amount, balance_after, kind, description) select id, 99, 1000, 1000, 'inicial', 'x' from craques.clubs limit 1`), code(/permission denied/));
  });

  test('só enxerga os próprios dados (RLS)', async () => {
    const r = await asUser(uid, `select count(*)::int n from craques.wallets`);
    assert.equal(r.rows[0].n, 1);
    const cards = await asUser(uid, `select count(distinct club_id)::int n from craques.player_cards`);
    assert.equal(cards.rows[0].n, 1);
    const clubs = await asUser(uid, `select count(*)::int n from craques.clubs where not is_ai`);
    assert.equal(clubs.rows[0].n, 1);
  });

  test('não lê perfis (hash do PIN), auditoria nem o gabarito do quiz', async () => {
    await assert.rejects(asUser(uid, `select * from craques.profiles`), code(/permission denied/));
    await assert.rejects(asUser(uid, `select * from craques.audit_log`), code(/permission denied/));
    await assert.rejects(asUser(uid, `select answer from craques.quiz_questions`), code(/permission denied/));
  });

  test('anônimo não executa as funções do jogo', async () => {
    const c = await pool.connect();
    try {
      await c.query('begin; set local role anon');
      await assert.rejects(c.query(`select craques.get_game_state()`), code(/permission denied/));
    } finally {
      await c.query('rollback');
      c.release();
    }
  });

  test('o app não inicia/finaliza partidas sozinho (só a Edge Function com service_role)', async () => {
    await assert.rejects(rpc(uid, 'match_start', [uid, 'vila-feliz', 'auto', 1, '{}'], ['uuid', 'text', 'text', 'bigint', 'jsonb']), code(/permission denied/));
    await assert.rejects(rpc(uid, 'finish_match', [uid, randomUUID(), '{}', '[]'], ['uuid', 'uuid', 'jsonb', 'jsonb']), code(/permission denied/));
  });

  test('ledger é imutável mesmo para o dono do banco', async () => {
    await assert.rejects(admin(`update craques.transactions set amount = 999999`), code(/imutável|imutavel|não pode|nao pode/i));
    await assert.rejects(admin(`delete from craques.transactions`), code(/imutável|imutavel|não pode|nao pode/i));
    await assert.rejects(admin(`update craques.wallets set balance = balance + 1`), code(/ledger|lançamento|lancamento/i));
  });
});

describe('escalação', () => {
  let uid;
  let s;
  before(async () => {
    uid = await newUser();
    s = await newClub(uid);
  });
  const save = (lu) =>
    rpc(uid, 'save_lineup', [lu.formationId, lu.starters, lu.bench, lu.captainId, lu.penaltyTakerId, lu.freeKickTakerId, lu.cornerTakerId], ['text', 'uuid[]', 'uuid[]', 'uuid', 'uuid', 'uuid', 'uuid']);

  test('salva formação e reservas válidas', async () => {
    const lu = { ...s.lineup, formationId: '4-4-2' };
    const after = await save(lu);
    assert.equal(after.lineup.formationId, '4-4-2');
    assert.deepEqual(after.lineup.starters, lu.starters);
  });

  test('rejeita jogador repetido, formação inexistente e capitão reserva', async () => {
    const dup = { ...s.lineup, starters: [s.lineup.starters[0], ...s.lineup.starters.slice(0, 10)] };
    await assert.rejects(save(dup), code(/ESCALACAO_INVALIDA/));
    await assert.rejects(save({ ...s.lineup, formationId: '1-1-8' }), code(/FORMACAO_INVALIDA/));
    await assert.rejects(save({ ...s.lineup, captainId: s.lineup.bench[0] }), code(/ESCALACAO_INVALIDA/));
  });

  test('rejeita carta de outro clube', async () => {
    const other = await newUser();
    const os = await newClub(other);
    await assert.rejects(save({ ...s.lineup, starters: [os.lineup.starters[0], ...s.lineup.starters.slice(1)] }), code(/CARTA_INEXISTENTE/));
  });
});

describe('pacotes e repetidas', () => {
  let uid;
  before(async () => {
    uid = await newUser();
    await newClub(uid);
  });

  test('abre o pacote prata: 4 cartas, pelo menos uma rara, vai para o álbum', async () => {
    const s = await rpc(uid, 'get_game_state');
    const r = await rpc(uid, 'open_pack', [s.packs[0].id]);
    assert.equal(r.opened.players.length, 4);
    const ids = r.opened.players.map((p) => p.playerId);
    const rar = await admin(`select rarity from craques.players where id = any($1)`, [ids]);
    assert.ok(rar.rows.some((x) => x.rarity !== 'comum'));
    assert.equal(r.state.packs.length, 0);
    for (const id of ids) assert.ok(r.state.album[id]);
    assert.equal(r.state.stats.packsOpened, 1);
  });

  test('não abre o mesmo pacote duas vezes', async () => {
    const s = await rpc(uid, 'get_game_state');
    await assert.rejects(rpc(uid, 'open_pack', [s.packHistory[0].id]), code(/PACOTE_INEXISTENTE/));
  });

  test('trocar repetida sem ter repetida é bloqueado', async () => {
    await assert.rejects(rpc(uid, 'exchange_duplicate', ['acad-01', 'moedas']), code(/SEM_REPETIDAS/));
  });
});

describe('partidas (Edge Function → service_role)', () => {
  let uid;
  before(async () => {
    uid = await newUser();
    await newClub(uid);
  });
  const start = (opp = 'vila-feliz') =>
    asService(`select craques.match_start($1::uuid, $2, 'auto', 123, '{"seed":123}'::jsonb) v`, [uid, opp]).then((r) => r.rows[0].v);
  const finish = (id, hg, ag) =>
    asService(`select craques.finish_match($1::uuid, $2::uuid, $3::jsonb, '[]'::jsonb) v`, [
      uid,
      id,
      JSON.stringify({ homeGoals: hg, awayGoals: ag, mvp: { name: 'Fulano' }, stats: {}, players: [], events: [{ minute: 10, type: 'gol', side: 'home', text: 'Gol!' }] }),
    ]).then((r) => r.rows[0].v);

  test('vitória paga prêmio da dificuldade + bônus por gol, igual ao app', async () => {
    const m = await start();
    assert.equal(m.opponent.id, 'vila-feliz');
    const before = await rpc(uid, 'get_game_state');
    const r = await finish(m.match_id, 2, 0);
    // vila-feliz é fácil: vitória 800 + 2 gols × 50
    assert.equal(m.opponent.difficulty, 'facil');
    assert.equal(r.coins, 900);
    assert.equal(r.state.wallet.balance, before.wallet.balance + 900);
    assert.equal(r.state.stats.wins, 1);
    assert.equal(r.state.matches[0].validated, true);
    assert.ok(r.state.achievements['primeira-vitoria']);
  });

  test('não finaliza a mesma partida duas vezes', async () => {
    const m = await start();
    await finish(m.match_id, 1, 1);
    await assert.rejects(finish(m.match_id, 5, 0), code(/PARTIDA_INVALIDA/));
  });

  test('começar outra partida sem terminar conta W.O. (derrota sem prêmio)', async () => {
    const before = await rpc(uid, 'get_game_state');
    await start();
    await start();
    const after = await rpc(uid, 'get_game_state');
    assert.equal(after.stats.losses, before.stats.losses + 1);
    assert.equal(after.wallet.balance, before.wallet.balance);
    assert.equal(after.matches[0].mvpName, 'W.O.');
  });

  test('placar absurdo é rejeitado', async () => {
    const m = await start();
    await assert.rejects(finish(m.match_id, 99, 0), code(/PARTIDA_INVALIDA/));
  });
});

describe('Quiz Escolar', () => {
  let uid;
  before(async () => {
    uid = await newUser();
    await newClub(uid);
  });
  const next = (level, subject = null) => rpc(uid, 'quiz_next', [subject, level]);
  const answerOf = async (questionId) => (await admin('select answer from craques.quiz_questions where id = $1', [questionId])).rows[0].answer;
  const answer = (attempt, choice) => rpc(uid, 'quiz_answer', [attempt, choice], ['uuid', 'int']);

  test('banco do servidor tem as mesmas perguntas do app', async () => {
    const r = await admin('select count(*)::int n from craques.quiz_questions where active');
    assert.equal(r.rows[0].n, QUIZ_QUESTIONS.length);
  });

  test('regras de nível do servidor = regras do app', async () => {
    for (const [lvl, rule] of Object.entries(QUIZ_RULES)) {
      const r = (await admin('select * from craques._quiz_rule($1)', [lvl])).rows[0];
      assert.deepEqual({ rarity: r.rarity, attempts: r.attempts, prizes: r.prizes, unlockFrom: r.unlock_from }, { rarity: rule.rarity, attempts: rule.attempts, prizes: rule.prizes, unlockFrom: rule.unlockFrom });
    }
  });

  test('a pergunta chega ao aparelho SEM o gabarito', async () => {
    const r = await next('facil', 'matematica');
    assert.equal(r.question.subject, 'matematica');
    assert.equal(r.question.options.length, 4);
    assert.equal(r.question.answer, undefined);
    assert.equal(r.question.explanation, undefined);
    assert.equal(r.state.quiz.levels.facil.attempts, 1);
    // responde errado de propósito
    const right = await answerOf(r.question.id);
    const res = await answer(r.attempt_id, (right + 1) % 4);
    assert.equal(res.result.correct, false);
    assert.equal(res.result.reward, null);
    assert.equal(res.result.correctIndex, right);
    assert.ok(res.result.explanation.length > 5);
  });

  test('nível médio começa bloqueado', async () => {
    await assert.rejects(next('medio'), code(/QUIZ_BLOQUEADO/));
  });

  test('acerto no fácil dá um jogador COMUM; não dá para responder duas vezes', async () => {
    const r = await next('facil', 'portugues');
    const res = await answer(r.attempt_id, await answerOf(r.question.id));
    assert.equal(res.result.correct, true);
    assert.ok(res.result.reward);
    const p = (await admin('select rarity from craques.players where id = $1', [res.result.reward.playerId])).rows[0];
    assert.equal(p.rarity, 'comum');
    assert.ok(res.state.album[res.result.reward.playerId]);
    await assert.rejects(answer(r.attempt_id, 0), code(/QUIZ_INVALIDO/));
  });

  test('pedir outra pergunta sem responder conta como erro', async () => {
    const a = await next('facil');
    const b = await next('facil');
    await assert.rejects(answer(a.attempt_id, 0), code(/QUIZ_INVALIDO/));
    await answer(b.attempt_id, await answerOf(b.question.id));
  });

  test('com 2 acertos no fácil abre o médio, que dá jogador RARO', async () => {
    const r = await next('medio', 'ciencias');
    const res = await answer(r.attempt_id, await answerOf(r.question.id));
    const p = (await admin('select rarity from craques.players where id = $1', [res.result.reward.playerId])).rows[0];
    assert.equal(p.rarity, 'raro');
  });

  test('limite diário de prêmios e de tentativas', async () => {
    // fácil: já tem 2 prêmios; mais 2 acertos chegam ao limite (4) e o próximo acerto não premia
    let last;
    for (let i = 0; i < 3; i++) {
      const r = await next('facil');
      last = await answer(r.attempt_id, await answerOf(r.question.id));
    }
    assert.equal(last.result.correct, true);
    assert.equal(last.result.reward, null);
    assert.equal(last.result.prizeLimitReached, true);
    assert.equal(last.state.quiz.levels.facil.prizes, QUIZ_RULES.facil.prizes);
    // gasta as tentativas restantes
    while ((await rpc(uid, 'get_game_state')).quiz.levels.facil.attempts < QUIZ_RULES.facil.attempts) {
      const r = await next('facil');
      await answer(r.attempt_id, 0);
    }
    await assert.rejects(next('facil'), code(/QUIZ_LIMITE/));
  });

  test('missão do quiz avança com os acertos', async () => {
    const s = await rpc(uid, 'get_game_state');
    const m = s.missions.find((x) => x.missionId === 'm-quiz');
    assert.equal(m.progress, 2);
  });
});

describe('catálogos do seed = app', () => {
  test('snapshot dos adversários montado no banco = o calculado pelo app', async () => {
    const catalog = demoCatalog();
    const opps = listOpponents(catalog);
    const r = await admin('select ai_key, ai_snapshot from craques.clubs where is_ai order by ai_key');
    assert.equal(r.rows.length, opps.length);
    for (const o of opps) {
      const row = r.rows.find((x) => x.ai_key === o.id);
      assert.deepEqual(row.ai_snapshot, JSON.parse(JSON.stringify(opponentSnapshot(o, catalog))), o.id);
    }
  });

  test('missões e conquistas', async () => {
    const m = await admin('select id from craques.missions order by id');
    assert.deepEqual(m.rows.map((r) => r.id), DAILY_MISSIONS.map((x) => x.id).sort());
    const a = await admin('select id from craques.achievements order by id');
    assert.deepEqual(a.rows.map((r) => r.id), ACHIEVEMENTS.map((x) => x.id).sort());
  });

  test('preço de venda do servidor = app', async () => {
    for (const [v, l] of [[1000, 1], [5400, 3], [123456, 10], [700, 2]]) {
      const r = await admin('select craques._sell_price($1, $2) p', [v, l]);
      assert.equal(r.rows[0].p, sellPrice(v, l), `valor ${v} nível ${l}`);
    }
  });
});

describe('responsável (PIN e limite de uso)', () => {
  let uid;
  before(async () => {
    uid = await newUser();
  });

  test('cria PIN com bcrypt e confere', async () => {
    const s = await rpc(uid, 'guardian_setup', ['4821', '2026-12-v1', 60], ['text', 'text', 'int']);
    assert.equal(s.hasPin, true);
    const h = (await admin('select pin_hash from craques.profiles where id = $1', [uid])).rows[0].pin_hash;
    assert.match(h, /^\$2[aby]\$/);
    assert.equal(await rpc(uid, 'guardian_verify_pin', ['4821']), true);
    assert.equal(await rpc(uid, 'guardian_verify_pin', ['0000']), false);
  });

  test('mudar limite exige PIN (e o erro conta para o bloqueio)', async () => {
    const failed = async () => (await admin('select pin_failed_count n from craques.profiles where id = $1', [uid])).rows[0].n;
    const before = await failed();
    assert.equal(await rpc(uid, 'guardian_set_limit', ['1111', 300], ['text', 'int']), null);
    assert.equal(await rpc(uid, 'guardian_extend_today', ['1111', 30], ['text', 'int']), null);
    assert.equal(await failed(), before + 2);
    assert.equal(await rpc(uid, 'guardian_verify_pin', ['4821']), true); // acerto zera a contagem
    const s = await rpc(uid, 'guardian_set_limit', ['4821', 90], ['text', 'int']);
    assert.equal(s.dailyLimitMinutes, 90);
  });

  test('uso diário soma no máximo 120 s por chamada', async () => {
    const s = await rpc(uid, 'guardian_add_usage', [100000], ['int']);
    assert.equal(s.usedTodaySeconds, 120);
  });

  test('5 erros bloqueiam o PIN por 5 minutos', async () => {
    for (let i = 0; i < 5; i++) await rpc(uid, 'guardian_verify_pin', ['9999']).catch(() => {});
    await assert.rejects(rpc(uid, 'guardian_verify_pin', ['4821']), code(/aguarde/));
  });
});

describe('LGPD', () => {
  test('exporta os dados e apaga tudo, inclusive a conta', async () => {
    const uid = await newUser();
    await newClub(uid);
    const exp = await rpc(uid, 'export_my_data');
    assert.equal(exp.jogo.club.name, 'Craques da Rua');
    assert.ok(exp.transacoes.length >= 1);
    await rpc(uid, 'delete_my_data');
    for (const t of ['auth.users', 'craques.profiles']) {
      const r = await admin(`select count(*)::int n from ${t} where id = $1`, [uid]);
      assert.equal(r.rows[0].n, 0, t);
    }
    const c = await admin('select count(*)::int n from craques.clubs where owner_id = $1', [uid]);
    assert.equal(c.rows[0].n, 0);
  });

  test('login de outro sistema do projeto: apaga só os dados do jogo e mantém a conta', async () => {
    const uid = await newUser('crm');
    await newClub(uid);
    await rpc(uid, 'delete_my_data');
    assert.equal((await admin('select count(*)::int n from auth.users where id = $1', [uid])).rows[0].n, 1);
    assert.equal((await admin('select count(*)::int n from public.perfis where id = $1', [uid])).rows[0].n, 1);
    assert.equal((await admin('select count(*)::int n from craques.clubs where owner_id = $1', [uid])).rows[0].n, 0);
  });
});

describe('convivência com outros sistemas no mesmo projeto', () => {
  test('nada do jogo fica em public e o gatilho do vizinho continua lá', async () => {
    const r = await admin(`select count(*)::int n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                            where n.nspname = 'public' and p.proname <> 'ao_criar_usuario'`);
    assert.equal(r.rows[0].n, 0);
    const t = await admin(`select tgname, tgfoid::regproc::text f from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal`);
    assert.deepEqual(t.rows, [{ tgname: 'on_auth_user_created', f: 'ao_criar_usuario' }]);
  });

  test('tabela public.transactions do vizinho intacta e ainda legível por ele', async () => {
    const uid = await newUser('crm');
    const r = await asUser(uid, 'select count(*)::int n from public.transactions');
    assert.equal(r.rows[0].n, 1);
  });

  test('anônimo não enxerga o schema do jogo', async () => {
    const c = await pool.connect();
    try {
      await c.query('begin');
      await c.query('set local role anon');
      await assert.rejects(c.query('select count(*) from craques.players'), code(/permission denied/));
    } finally {
      await c.query('rollback');
      c.release();
    }
  });
});
