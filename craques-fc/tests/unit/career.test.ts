import { beforeEach, describe, expect, it } from 'vitest';
import { COMPETITIONS, ME, awaitingPenalties, createChampionship, fixtureVenue, getCompetition, leagueTable, myFixture, recordMyPenalties, recordMyScore, roundName, totalRounds, winnerOf } from '@/domain/championship.ts';
import { isGameError } from '@/domain/errors.ts';
import * as game from '@/domain/game.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import { simulateMatch } from '@/domain/match/engine.ts';
import { listOpponents, opponentSnapshot } from '@/domain/opponents.ts';
import { shootoutStatus } from '@/domain/penalty.ts';
import { createRng } from '@/domain/rng.ts';
import { cardAttributes } from '@/domain/squad.ts';
import { STADIUM_LEVELS } from '@/domain/stadium.ts';
import { TRAINING_RULES } from '@/domain/training.ts';
import type { GameState } from '@/domain/types.ts';
import { createBackup, parseBackup } from '@/services/backup.ts';
import { LocalBackend } from '@/services/local-backend.ts';
import { IDENTITY, catalog, makeCtx, newGame } from './helpers.ts';

const expectCode = (fn: () => unknown, code: string) => {
  try {
    fn();
  } catch (e) {
    expect(isGameError(e) && e.code).toBe(code);
    return;
  }
  throw new Error(`esperava erro ${code}`);
};

const rich = (s: GameState, coins: number): GameState => ({ ...s, wallet: { ...s.wallet, balance: coins } });
const opponents = listOpponents(catalog);
const strength = (id: string) => opponents.find((o) => o.id === id)?.overall ?? 70;

describe('estádio', () => {
  it('melhora nível a nível, cobra uma vez e para no máximo', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const up = game.upgradeStadium(s, 'req-estadio-1', ctx);
    expect(up.stadium).toMatchObject({ level: 2, capacity: 10_000 });
    expect(up.wallet.balance).toBe(s.wallet.balance - 10_000);
    expect(verifyLedger(up.wallet).ok).toBe(true);
    expectCode(() => game.upgradeStadium(rich(up, 1_000_000), 'req-estadio-1', ctx), 'REQUISICAO_DUPLICADA');
    expectCode(() => game.upgradeStadium(up, 'req-estadio-2', ctx), 'SALDO_INSUFICIENTE');
    const top = { ...rich(s, 1_000_000), stadium: { ...s.stadium, level: STADIUM_LEVELS.length } };
    expectCode(() => game.upgradeStadium(top, 'req-estadio-3', ctx), 'ESTADIO_MAXIMO');
  });

  it('bilheteria e torcida só valem em casa; no nível 1 nada muda', () => {
    const ctx = makeCtx();
    const base = newGame(ctx);
    const s = { ...base, stadium: { ...base.stadium, level: 5 } };
    expect(game.buildHomeSnapshot(base, catalog).boost).toBe(1);
    expect(game.buildHomeSnapshot(s, catalog).boost).toBeCloseTo(1.02);
    expect(game.buildHomeSnapshot(s, catalog, false).boost).toBe(1);
    const opp = opponents[0]!;
    const result = simulateMatch({ seed: 7, home: game.buildHomeSnapshot(s, catalog), away: opponentSnapshot(opp, catalog) });
    const args = { mode: 'auto' as const, opponentId: opp.id, opponentName: opp.name, difficulty: opp.difficulty, result, validated: false };
    const coins = game.matchCoins(opp.difficulty, result.homeGoals, result.awayGoals);
    const home = game.applyMatchResult(s, { ...args, matchId: 'casa' }, createRng(1), ctx);
    const away = game.applyMatchResult(s, { ...args, matchId: 'fora', atHome: false }, createRng(1), ctx);
    expect(home.gate).toBe(600);
    expect(home.state.wallet.balance).toBe(s.wallet.balance + coins + 600);
    expect(away.state.wallet.balance).toBe(s.wallet.balance + coins);
  });

  it('troca o nome com limite de tamanho', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    expect(game.renameStadium(s, '  Arena   do Gui ', ctx).stadium.name).toBe('Arena do Gui');
    expectCode(() => game.renameStadium(s, 'ab', ctx), 'VALOR_INVALIDO');
  });
});

describe('treinamento', () => {
  it('melhora o atributo que vale em campo, dá XP e o jogador descansa', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const id = s.lineup.starters[10]!;
    const player = catalog.require(s.cards.find((c) => c.id === id)!.playerId);
    const { state, result } = game.trainCard(s, id, 'finalizacao', 100, ctx);
    expect(result).toMatchObject({ quality: 'otimo', points: 2, xp: 60 });
    const card = state.cards.find((c) => c.id === id)!;
    expect(card.xp).toBe(60);
    expect(cardAttributes(player, card).finalizacao).toBe(player.attributes.finalizacao + 2);
    expect(game.buildHomeSnapshot(state, catalog).starters[10]!.attributes.finalizacao).toBe(player.attributes.finalizacao + 2);
    expect(state.missions.find((m) => m.missionId === 'm-treino')!.progress).toBe(1);
    expectCode(() => game.trainCard(state, id, 'passe', 50, ctx), 'TREINO_INDISPONIVEL');
    const amanha = makeCtx(new Date('2026-12-25T15:00:00Z'));
    expect(game.trainCard(state, id, 'finalizacao', 10, amanha).result).toMatchObject({ quality: 'regular', points: 1 });
  });

  it('respeita o limite por dia, o máximo por atributo e entradas inválidas', () => {
    const ctx = makeCtx();
    let s = newGame(ctx);
    expectCode(() => game.trainCard(s, 'nao-existe', 'passe', 50, ctx), 'CARTA_INEXISTENTE');
    expectCode(() => game.trainCard(s, s.cards[0]!.id, 'constructor' as never, 50, ctx), 'VALOR_INVALIDO');
    expectCode(() => game.trainCard(s, s.cards[0]!.id, 'passe', 101, ctx), 'VALOR_INVALIDO');
    for (let i = 0; i < TRAINING_RULES.perDay; i++) s = game.trainCard(s, s.cards[i]!.id, 'passe', 60, ctx).state;
    expectCode(() => game.trainCard(s, s.cards[10]!.id, 'passe', 60, ctx), 'TREINO_INDISPONIVEL');
    const maxed = { ...newGame(ctx) };
    maxed.cards = maxed.cards.map((c, i) => (i === 0 ? { ...c, training: { passe: TRAINING_RULES.maxPerAttribute - 1 } } : c));
    const last = game.trainCard(maxed, maxed.cards[0]!.id, 'passe', 100, ctx);
    expect(last.result.points).toBe(1);
    const tomorrow = makeCtx(new Date('2026-12-26T15:00:00Z'));
    expectCode(() => game.trainCard(last.state, maxed.cards[0]!.id, 'passe', 100, tomorrow), 'TREINO_INDISPONIVEL');
  });
});

describe('campeonatos: tabelas e chaves', () => {
  it('todos os participantes existem e o número de times fecha a chave', () => {
    for (const c of COMPETITIONS) {
      expect(new Set(c.opponentIds).size).toBe(c.opponentIds.length);
      for (const id of c.opponentIds) expect(opponents.some((o) => o.id === id), id).toBe(true);
      expect(Number.isInteger(totalRounds(c))).toBe(true);
    }
    expect(roundName(getCompetition('mundial')!, 1)).toBe('Oitavas de final');
    expect(roundName(getCompetition('bairro')!, 3)).toBe('Final');
  });

  it('liga: cada time joga uma vez com cada outro e uma vez por rodada', () => {
    const c = getCompetition('liga')!;
    const ch = createChampionship(c, 1, '2026-01-01', createRng(3));
    expect(ch.fixtures).toHaveLength(28);
    expect(new Set(ch.fixtures.map((f) => [f.home, f.away].sort().join('|'))).size).toBe(28);
    for (let r = 1; r <= 7; r++) expect(new Set(ch.fixtures.filter((f) => f.round === r).flatMap((f) => [f.home, f.away])).size).toBe(8);
    const homes = ch.fixtures.filter((f) => f.home === ME).length;
    expect(homes).toBeGreaterThanOrEqual(3);
    expect(homes).toBeLessThanOrEqual(4);
  });

  it('300 edições de cada campeonato terminam com campeão e colocação coerentes', () => {
    for (const c of COMPETITIONS) {
      const rng = createRng(99);
      for (let i = 0; i < 300; i++) {
        let ch = createChampionship(c, 1, '2026-01-01', rng);
        let games = 0;
        while (!ch.finished) {
          expect(myFixture(ch)).not.toBeNull();
          ch = awaitingPenalties(c, ch) ? recordMyPenalties(c, ch, rng.next() < 0.5 ? 5 : 3, 4, strength, rng) : recordMyScore(c, ch, rng.int(0, 3), rng.int(0, 2), strength, rng);
          if (++games > 20) throw new Error('não termina');
        }
        expect(ch.fixtures.every((f) => f.hg !== null && f.ag !== null)).toBe(true);
        expect(ch.position === 1).toBe(ch.champion === ME);
        if (c.format === 'liga') {
          const table = leagueTable(ch);
          expect(table.every((r) => r.played === 7)).toBe(true);
          expect(table[ch.position! - 1]!.team).toBe(ME);
        } else {
          expect(ch.fixtures).toHaveLength(c.opponentIds.length);
          expect(ch.fixtures.every((f) => winnerOf(f))).toBe(true);
          expect(winnerOf(ch.fixtures.at(-1)!)).toBe(ch.champion);
          const lost = ch.fixtures.find((f) => (f.home === ME || f.away === ME) && winnerOf(f) !== ME);
          expect(ch.position).toBe(lost ? 2 ** (totalRounds(c) - lost.round) + 1 : 1);
        }
      }
    }
  });
});

describe('campeonatos: prêmios e pênaltis', () => {
  const start = (id: string) => {
    const ctx = makeCtx();
    return { ctx, s: game.startChampionship(newGame(ctx), id, createRng(5), ctx) };
  };

  it('campeão ganha moedas, pacote e taça uma única vez; nova edição só depois de terminar', () => {
    const { ctx, s: first } = start('bairro');
    let s = first;
    expectCode(() => game.startChampionship(s, 'bairro', createRng(1), ctx), 'CAMPEONATO_INVALIDO');
    expectCode(() => game.startChampionship(s, 'nada', createRng(1), ctx), 'CAMPEONATO_INVALIDO');
    for (let i = 0; i < 3; i++) {
      const r = game.applyChampionshipScore(s, 'bairro', 2, 0, createRng(i), ctx);
      expect(r.update.status).toBe(i === 2 ? 'fim' : 'segue');
      s = r.state;
    }
    expect(s.wallet.balance).toBe(first.wallet.balance + 3_000);
    expect(s.packs.map((p) => p.type)).toEqual([...first.packs.map((p) => p.type), 'bronze']);
    expect(s.trophies).toHaveLength(1);
    expect(s.achievements['primeira-taca']).toBeDefined();
    expect(verifyLedger(s.wallet).ok).toBe(true);
    expectCode(() => game.applyChampionshipScore(s, 'bairro', 2, 0, createRng(1), ctx), 'CAMPEONATO_INVALIDO');
    expect(game.startChampionship(s, 'bairro', createRng(8), ctx).championships!.bairro!.edition).toBe(2);
  });

  it('derrota elimina no mata-mata, mas na liga segue o jogo', () => {
    const cup = start('americas');
    const out = game.applyChampionshipScore(cup.s, 'americas', 0, 1, createRng(1), cup.ctx);
    expect(out.update).toMatchObject({ status: 'fim', position: 5, reward: null });
    expect(out.state.trophies ?? []).toHaveLength(0);
    const league = start('liga');
    expect(game.applyChampionshipScore(league.s, 'liga', 0, 1, createRng(1), league.ctx).update.status).toBe('segue');
    expect(game.applyChampionshipScore(league.s, 'liga', 1, 1, createRng(1), league.ctx).update.status).toBe('segue');
  });

  it('empate no mata-mata abre os pênaltis e o resultado deles decide a vaga', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const { ctx, s } = start('bairro');
      const r = game.applyChampionshipScore(s, 'bairro', 1, 1, createRng(seed), ctx);
      expect(r.update.status).toBe('penaltis');
      let cur = r.state;
      const session = cur.penalty!.pending!;
      expect(session.tie).toBe('bairro');
      expectCode(() => game.penaltyStart(cur, 'vila-feliz', 1, ctx), 'PENALTI_INVALIDO');
      expectCode(() => game.applyChampionshipScore(cur, 'bairro', 3, 0, createRng(1), ctx), 'CAMPEONATO_INVALIDO');
      for (;;) {
        const k = game.penaltyKick(cur, session.id, shootoutStatus(cur.penalty!.pending!.kicks).next === 'casa' ? 3 : 0, ctx);
        cur = k.state;
        if (!k.result.status.finished) continue;
        const won = k.result.status.outcome === 'vitoria';
        seen.add(k.result.status.outcome!);
        expect(k.result.coins).toBe(0);
        expect(k.result.championship!.status).toBe(won ? 'segue' : 'fim');
        expect(cur.championships!.bairro!.finished).toBe(!won);
        break;
      }
      expect(cur.penalty!.pending).toBeNull();
      expect(cur.penalty!.played).toBe(0);
    }
    expect(seen.has('vitoria') && seen.has('derrota')).toBe(true);
  });
});

describe('LocalBackend: campeonato e progresso em arquivo', () => {
  beforeEach(() => localStorage.clear());

  it('sair no meio não troca o jogo nem o sorteio, e um amistoso não atrapalha', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    await b.startChampionship('liga');
    const a = await b.startChampionshipMatch('liga', 'auto');
    const friendly = await b.startMatch('vila-feliz', 'auto');
    const again = await b.startChampionshipMatch('liga', 'interativo');
    expect(again.matchId).toBe(a.matchId);
    expect(again.input).toEqual(a.input);
    expect(a.competition!.venue).toBe(fixtureVenue(getCompetition('liga')!, myFixture((await b.load())!.championships!.liga!)!));
    const fin = await b.finishMatch(a.matchId, []);
    expect(fin.championship).toMatchObject({ competitionId: 'liga', status: 'segue' });
    expect(fin.state.matches[0]!.competition).toBe('Liga Nacional');
    expect(fin.state.championships!.liga!.round).toBe(2);
    await expect(b.finishMatch(a.matchId, [])).rejects.toThrow();
    expect((await b.finishMatch(friendly.matchId, [])).championship).toBeUndefined();
    expect((await b.load())!.stats).toMatchObject({ played: 2 });
    expect((await b.startChampionshipMatch('liga', 'auto')).matchId).not.toBe(a.matchId);
  });

  it('salva em arquivo sem o PIN e restaura em outro aparelho', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    await b.upgradeStadium('req-estadio-9');
    localStorage.setItem('craques-fc:v1:guardian', JSON.stringify({ pinHash: 'segredo' }));
    const text = JSON.stringify(await b.createBackup());
    expect(text).not.toContain('segredo');
    localStorage.clear();
    const other = new LocalBackend();
    await other.createClub({ nickname: 'Outro', identity: IDENTITY });
    const restored = await other.restoreBackup(text);
    expect(restored.profile.nickname).toBe('Gui');
    expect((await new LocalBackend().load())!.stadium.level).toBe(2);
  });

  it('recusa arquivo errado, cortado ou alterado sem perder o progresso atual', async () => {
    const b = new LocalBackend();
    const s = await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    const good = createBackup(s, new Date());
    expect(parseBackup(JSON.stringify(good)).state.club.name).toBe(IDENTITY.name);
    const bad = [
      '',
      '[]',
      'null',
      '{"app":"outro"}',
      JSON.stringify(good).slice(0, -50),
      JSON.stringify({ ...good, state: { ...s, club: { ...s.club, level: 50 } } }),
      JSON.stringify({ ...good, version: 2 }),
      JSON.stringify(createBackup({ ...s, wallet: { ...s.wallet, balance: 999_999 } }, new Date())),
      JSON.stringify(createBackup({ ...s, cards: 'x' } as never, new Date())),
    ];
    for (const text of bad) await expect(b.restoreBackup(text)).rejects.toMatchObject({ code: 'ARQUIVO_INVALIDO' });
    expect((await b.load())!.profile.nickname).toBe('Gui');
    // arquivo antigo de "Baixar meus dados"
    expect(parseBackup(JSON.stringify(await b.exportData())).state.profile.nickname).toBe('Gui');
  });
});
