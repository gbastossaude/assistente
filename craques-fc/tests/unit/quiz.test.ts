import { describe, expect, it } from 'vitest';
import { QUIZ_QUESTIONS } from '@/domain/quiz/bank.ts';
import { QUIZ_LEVELS, QUIZ_RULES, QUIZ_SUBJECTS, quizLevelStatus, quizOf } from '@/domain/quiz/quiz.ts';
import { createRng } from '@/domain/rng.ts';
import * as game from '@/domain/game.ts';
import { isGameError } from '@/domain/errors.ts';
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
function answerRight(s: GameState, level: Parameters<typeof game.quizNext>[2], ctx = makeCtx()) {
  const q = ask(s, level, ctx);
  return reply(q.state, q.attemptId, rightOf(q.question.id), ctx);
}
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
  it('acerto no Fácil dá jogador Comum e entra no elenco/álbum', () => {
    const s = newGame();
    const r = answerRight(s, 'facil');
    expect(r.result.correct).toBe(true);
    const p = catalog.require(r.result.reward!.playerId);
    expect(p.rarity).toBe('comum');
    expect(r.state.album[p.id]).toBeDefined();
    expect(r.state.cards.some((c) => c.playerId === p.id && c.origin === 'quiz')).toBe(true);
    expect(r.state.missions.find((m) => m.missionId === 'm-quiz')!.progress).toBe(1);
  });

  it('cada nível dá a raridade certa (Médio → Raro, Difícil → Épico, Desafio → Lendário)', () => {
    let s = newGame();
    for (const level of ['facil', 'medio', 'dificil', 'desafio'] as const) {
      const a = answerRight(s, level);
      const b = answerRight(a.state, level);
      expect(catalog.require(a.result.reward!.playerId).rarity).toBe(QUIZ_RULES[level].rarity);
      s = b.state;
    }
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
    const r = answerRight(s, 'desafio');
    expect(r.result.reward).not.toBeNull();
    expect(catalog.get(r.result.reward!.playerId)!.rarity).toBe('lendario');
  });

  it('não responde duas vezes; pular conta como erro', () => {
    const s = newGame();
    const a = ask(s, 'facil');
    const done = reply(a.state, a.attemptId, rightOf(a.question.id));
    expect(code(() => reply(done.state, a.attemptId, rightOf(a.question.id)))).toBe('QUIZ_INVALIDO');
    const b = ask(done.state, 'facil');
    const c = ask(b.state, 'facil');
    expect(code(() => reply(c.state, b.attemptId, 0))).toBe('QUIZ_INVALIDO');
    expect(c.state.quiz!.totalAnswered).toBe(2);
  });

  it('perguntas ilimitadas; limite diário só de prêmios, renovado no dia seguinte', () => {
    let s = newGame();
    for (let i = 0; i < QUIZ_RULES.facil.prizes; i++) s = answerRight(s, 'facil').state;
    const extra = answerRight(s, 'facil');
    expect(extra.result.correct).toBe(true);
    expect(extra.result.reward).toBeNull();
    expect(extra.result.prizeLimitReached).toBe(true);
    s = extra.state;
    for (let i = 0; i < 60; i++) {
      const q = ask(s, 'facil');
      s = reply(q.state, q.attemptId, 0).state;
    }
    expect(code(() => ask(s, 'facil'))).toBeNull();
    expect(quizLevelStatus(quizOf(s, makeCtx().now)).find((x) => x.level === 'facil')!.prizesLeft).toBe(0);
    const tomorrow = makeCtx(new Date('2026-12-25T15:00:00Z'));
    const next = answerRight(s, 'facil', tomorrow);
    expect(next.result.reward).not.toBeNull();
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
    const r = answerRight(s, 'facil', ctx);
    expect(r.result.reward!.duplicate).toBe(true);
    expect(r.state.cards.length).toBe(30);
    expect(r.state.album[r.result.reward!.playerId]!.duplicates).toBe(1);
  });
});
