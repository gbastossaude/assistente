import { describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS } from '@/domain/quiz/bank.ts';
import { QUIZ_LEVELS, QUIZ_RULES, QUIZ_SUBJECTS, quizLevelStatus, quizOf } from '@/domain/quiz/quiz.ts';
import { createRng } from '@/domain/rng.ts';
import * as game from '@/domain/game.ts';
import { isGameError } from '@/domain/errors.ts';
import { simulateMatch } from '@/domain/match/engine.ts';
import { listOpponents, opponentSnapshot } from '@/domain/opponents.ts';
import { fieldCard, resolveCards, teamOverall } from '@/domain/squad.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import type { GameState } from '@/domain/types.ts';
import { catalog, makeCtx, newGame } from './helpers.ts';

const bank = QUIZ_QUESTIONS;
const rightOf = (id: string) => bank.find((q) => q.id === id)!.answer;

function ask(s: GameState, level: Parameters<typeof game.quizNext>[2], ctx = makeCtx(), subject: Parameters<typeof game.quizNext>[1] = null) {
  return game.quizNext(s, subject, level, bank, createRng(Math.floor(Math.random() * 1e9)), ctx);
}
function reply(s: GameState, attemptId: string, choice: number, ctx = makeCtx()) {
  return game.quizAnswer(s, attemptId, choice, bank, createRng(Math.floor(Math.random() * 1e9)), ctx);
}
/** Joga uma rodada inteira: `pattern` diz quais respostas acertar. */
function playRound(s: GameState, level: Parameters<typeof game.quizNext>[2], pattern: boolean[], ctx = makeCtx()) {
  let cur = s;
  let last: game.QuizAnswerResult | null = null;
  for (const hit of pattern) {
    const q = ask(cur, level, ctx);
    const right = rightOf(q.question.id);
    const r = reply(q.state, q.attemptId, hit ? right : (right + 1) % 4, ctx);
    cur = r.state;
    last = r.result;
  }
  return { state: cur, result: last! };
}
const [Y, N] = [true, false];

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return isGameError(e) ? e.code : String(e);
  }
  return null;
};

describe('banco de perguntas', () => {
  it('tem perguntas para cada matéria e nível, com ids únicos e gabarito válido', () => {
    expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    for (const s of QUIZ_SUBJECTS) for (const l of QUIZ_LEVELS) expect(bank.filter((q) => q.subject === s && q.level === l).length).toBe(40);
    // perguntas originais continuam com os mesmos ids
    expect(bank.find((q) => q.id === 'pt-f-01')!.prompt).toContain('substantivo');
    expect(bank.find((q) => q.id === 'ci-x-08')!.prompt).toContain('vasos');
    // enunciados não se repetem
    expect(new Set(bank.map((q) => q.prompt)).size).toBe(bank.length);
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThanOrEqual(3);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
  });

  it('respostas de matemática conferem com o cálculo', () => {
    const calc: Record<string, number> = { 'mt-f-01': 7 + 8, 'mt-f-02': 12 - 5, 'mt-f-03': 6 * 3, 'mt-f-04': 20 / 4, 'mt-m-01': 9 * 7, 'mt-m-02': 144 / 12, 'mt-d-01': 25 * 12, 'mt-d-02': 1000 - 368, 'mt-d-08': 3 + 4 * 2, 'mt-x-01': 3 * 7 + 5, 'mt-x-02': 10000 / 1250, 'mt-x-03': 0.25 * 80, 'mt-x-04': 54 * 3, 'mt-x-06': (6 + 8 + 10) / 3, 'mt-x-08': (150 / 5) * 2 };
    for (const [id, value] of Object.entries(calc)) {
      const q = bank.find((x) => x.id === id)!;
      expect(Number(q.options[q.answer].replace('.', '').replace(',', '.')), id).toBe(value);
    }
  });

  it('a pergunta enviada ao jogador não leva o gabarito', () => {
    const s = newGame();
    const r = ask(s, 'facil');
    expect(r.question).not.toHaveProperty('answer');
    expect(r.question).not.toHaveProperty('explanation');
  });
});

describe('regras do quiz', () => {
  it('uma figurinha por rodada: só na 5ª pergunta e só com a maioria de acertos', () => {
    const s = newGame();
    // 4 acertos seguidos ainda não entregam nada
    const four = playRound(s, 'facil', [Y, Y, Y, Y]);
    expect(four.result.reward).toBeNull();
    expect(four.state.cards.length).toBe(s.cards.length);
    // rodada perfeita dá UMA carta, não cinco
    const five = playRound(four.state, 'facil', [Y]);
    expect(five.result.round).toEqual({ results: [Y, Y, Y, Y, Y], correct: 5, finished: true });
    expect(five.state.cards.length).toBe(s.cards.length + 1);
    const p = catalog.require(five.result.reward!.playerId);
    expect(p.rarity).toBe('comum');
    expect(five.state.album[p.id]).toBeDefined();
    expect(five.state.cards.some((c) => c.playerId === p.id && c.origin === 'quiz')).toBe(true);
    expect(five.state.missions.find((m) => m.missionId === 'm-quiz')!.progress).toBe(2);
    expect(five.state.quiz!.round).toBeNull();
  });

  it('em todos os níveis: 3 acertos ganham a raridade do nível, 2 não ganham', () => {
    for (const level of QUIZ_LEVELS) {
      const s = newGame();
      const won = playRound(s, level, [N, Y, N, Y, Y]);
      expect(catalog.require(won.result.reward!.playerId).rarity).toBe(QUIZ_RULES[level].rarity);
      expect(won.state.cards.length).toBe(s.cards.length + 1);
      const lost = playRound(s, level, [Y, Y, N, N, N]);
      expect(lost.result.round).toMatchObject({ correct: 2, finished: true });
      expect(lost.result.reward).toBeNull();
      expect(lost.state.cards.length).toBe(s.cards.length);
    }
  });

  it('sair no meio guarda a rodada e a pergunta; trocar de nível ou matéria começa outra', () => {
    const s = playRound(newGame(), 'medio', [Y, N]).state;
    const a = ask(s, 'medio');
    const again = ask(a.state, 'medio');
    expect(again.attemptId).toBe(a.attemptId);
    expect(again.question).toEqual(a.question);
    expect(again.state.quiz!.round!.results).toEqual([Y, N]);
    expect(ask(a.state, 'medio', makeCtx(), 'ciencias').state.quiz!.round).toEqual({ level: 'medio', subject: 'ciencias', results: [] });
    const other = ask(a.state, 'facil');
    expect(other.state.quiz!.round!.results).toEqual([]);
    expect(code(() => reply(other.state, a.attemptId, 0))).toBe('QUIZ_INVALIDO');
    // a rodada continua no dia seguinte
    const amanha = makeCtx(new Date(makeCtx().now.getTime() + 24 * 3600_000));
    expect(ask(a.state, 'medio', amanha).state.quiz!.round!.results).toEqual([Y, N]);
  });

  it('save antigo, sem rodada, continua funcionando', () => {
    const q = ask(newGame(), 'facil');
    const { round: _round, ...old } = q.state.quiz!;
    const r = reply({ ...q.state, quiz: old }, q.attemptId, rightOf(q.question.id));
    expect(r.result.round).toMatchObject({ correct: 1, finished: false });
    expect(r.result.reward).toBeNull();
  });

  it('erro não dá prêmio e mostra a resposta certa com explicação', () => {
    const s = newGame();
    const q = ask(s, 'facil');
    const right = rightOf(q.question.id);
    const r = reply(q.state, q.attemptId, (right + 1) % 4);
    expect(r.result.correct).toBe(false);
    expect(r.result.reward).toBeNull();
    expect(r.result.correctIndex).toBe(right);
    expect(r.state.cards.length).toBe(s.cards.length);
  });

  it('todos os níveis ficam abertos desde o começo', () => {
    const s = newGame();
    for (const lvl of ['facil', 'medio', 'dificil', 'desafio'] as const) expect(code(() => ask(s, lvl))).toBeNull();
  });

  it('não responde a mesma pergunta duas vezes', () => {
    const a = ask(newGame(), 'facil');
    const done = reply(a.state, a.attemptId, rightOf(a.question.id));
    expect(code(() => reply(done.state, a.attemptId, rightOf(a.question.id)))).toBe('QUIZ_INVALIDO');
  });

  it('sem limite de rodadas por dia', () => {
    let s = newGame();
    for (let i = 0; i < 12; i++) {
      const r = playRound(s, 'desafio', [Y, Y, Y, N, N]);
      expect(r.result.reward).not.toBeNull();
      s = r.state;
    }
    expect(s.cards.length).toBe(30);
    expect(quizLevelStatus(quizOf(s, makeCtx().now)).find((x) => x.level === 'desafio')!.today).toEqual({ attempts: 60, correct: 36, prizes: 12 });
    expect(verifyLedger(s.wallet).ok).toBe(true);
  });

  it('conquista "Craque da escola" com 20 acertos', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const quiz = { ...quizOf(s, ctx.now), totalCorrect: 20 };
    const ev = game.evaluateAchievements({ ...s, quiz }, ctx);
    expect(ev.achievements['estudioso']).toBeDefined();
  });

  it('carta repetida vai para as repetidas do álbum (não duplica no elenco)', () => {
    const ctx = makeCtx();
    let s = newGame(ctx);
    // elenco cheio: todo prêmio vira repetida
    const fill = catalog.market.filter((p) => p.rarity !== 'comum').slice(0, 30 - s.cards.length);
    s = { ...s, cards: [...s.cards, ...fill.map((p, i) => ({ id: `fill-${i}`, playerId: p.id, origin: 'mercado' as const, acquiredAt: '', level: 1, xp: 0, pricePaid: 0 }))] };
    const r = playRound(s, 'facil', [Y, Y, Y, Y, Y], ctx);
    expect(r.result.reward!.duplicate).toBe(true);
    expect(r.state.cards.length).toBe(30);
    expect(r.state.album[r.result.reward!.playerId]!.duplicates).toBe(1);
  });
});

describe('jogadores melhores, time mais forte', () => {
  const strongCard = (s: GameState, position: string) => {
    const p = catalog.collectible.find((x) => x.rarity === 'lendario' && x.position === position)!;
    return { ...s, cards: [...s.cards, { id: 'craque', playerId: p.id, origin: 'quiz' as const, acquiredAt: '', level: 1, xp: 0, pricePaid: 0 }] };
  };

  it('o craque entra na melhor posição, quem sai vai para o banco e a escalação continua válida', () => {
    const ctx = makeCtx();
    for (const pos of ['GOL', 'ZAG', 'ATA']) {
      const s = strongCard(newGame(ctx), pos);
      const resolved = resolveCards(s.cards, catalog);
      const swap = fieldCard(s.lineup, resolved, 'craque')!;
      const out = resolved.get(swap.replacedId!)!;
      expect(out.player.position).toBe(pos);
      expect(swap.lineup.starters.filter((id, i) => id !== s.lineup.starters[i])).toEqual(['craque']);
      expect(teamOverall(swap.lineup, resolved)).toBeGreaterThan(teamOverall(s.lineup, resolved));
      const saved = game.saveLineup(s, swap.lineup, ctx);
      expect(fieldCard(saved.lineup, resolved, 'craque')).toBeNull();
    }
  });

  it('capitão substituído passa a braçadeira; jogador mais fraco não entra', () => {
    const ctx = makeCtx();
    const base = strongCard(newGame(ctx), 'GOL');
    const resolved = resolveCards(base.cards, catalog);
    const gk = base.lineup.starters[0]!;
    const swap = fieldCard({ ...base.lineup, captainId: gk }, resolved, 'craque')!;
    expect(swap.replacedId).toBe(gk);
    expect(swap.lineup.captainId).toBe('craque');
    expect(fieldCard(swap.lineup, resolved, gk)).toBeNull();
  });

  it('time com mais craques ganha mais jogos', () => {
    const ctx = makeCtx();
    const opponents = listOpponents(catalog).filter((o) => o.difficulty === 'dificil' || o.difficulty === 'medio');
    const wins = (rounds: number) => {
      let s = newGame(ctx);
      for (let i = 0; i < rounds; i++) {
        const r = playRound(s, 'desafio', [Y, Y, Y, N, N], ctx);
        const card = r.state.cards.find((c) => c.playerId === r.result.reward!.playerId)!;
        const swap = fieldCard(r.state.lineup, resolveCards(r.state.cards, catalog), card.id);
        s = swap ? game.saveLineup(r.state, swap.lineup, ctx) : r.state;
      }
      const home = game.buildHomeSnapshot(s, catalog);
      let w = 0;
      for (const o of opponents) for (let seed = 0; seed < 25; seed++) {
        const m = simulateMatch({ seed, home, away: opponentSnapshot(o, catalog) });
        if (m.homeGoals > m.awayGoals) w++;
      }
      return w / (opponents.length * 25);
    };
    const [none, some, many] = [wins(0), wins(5), wins(12)];
    expect(some).toBeGreaterThan(none + 0.05);
    expect(many).toBeGreaterThan(some + 0.05);
  });
});
