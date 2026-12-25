import { describe, expect, it } from 'vitest';
import * as game from '@/domain/game.ts';
import { isGameError } from '@/domain/errors.ts';
import { listOpponents } from '@/domain/opponents.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import { PENALTY_RULES, resolveKick, shootoutStatus, type PenaltyKick } from '@/domain/penalty.ts';
import { createRng } from '@/domain/rng.ts';
import type { GameState } from '@/domain/types.ts';
import { catalog, makeCtx, newGame } from './helpers.ts';

const k = (side: 'casa' | 'fora', result: PenaltyKick['result']): PenaltyKick => ({ side, kicker: 'x', zone: 3, dive: 0, result });
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return isGameError(e) ? e.code : String(e);
  }
  return null;
};

/** Joga uma disputa inteira escolhendo sempre o mesmo canto/lado. */
function playOut(s: GameState, ctx = makeCtx()) {
  let state = s;
  let last: ReturnType<typeof game.penaltyKick>['result'] | null = null;
  for (let i = 0; i < 2 * PENALTY_RULES.maxRounds + 2 && state.penalty?.pending; i++) {
    const st = shootoutStatus(state.penalty.pending.kicks);
    const r = game.penaltyKick(state, state.penalty.pending.id, st.next === 'casa' ? 3 : 0, ctx);
    state = r.state;
    last = r.result;
  }
  return { state, last: last! };
}

describe('pênaltis: regras da disputa', () => {
  it('termina antes das 5 cobranças quando um lado não alcança mais o outro', () => {
    const kicks = [k('casa', 'gol'), k('fora', 'defesa'), k('casa', 'gol'), k('fora', 'fora'), k('casa', 'gol'), k('fora', 'defesa')];
    const st = shootoutStatus(kicks);
    expect(st.finished).toBe(true);
    expect(st.outcome).toBe('vitoria');
  });

  it('empate em 5 a 5 vai para morte súbita e decide na rodada', () => {
    const ten = Array.from({ length: 10 }, (_, i) => k(i % 2 === 0 ? 'casa' : 'fora', 'gol'));
    expect(shootoutStatus(ten).finished).toBe(false);
    expect(shootoutStatus(ten).suddenDeath).toBe(true);
    expect(shootoutStatus([...ten, k('casa', 'gol')]).finished).toBe(false);
    const st = shootoutStatus([...ten, k('casa', 'gol'), k('fora', 'defesa')]);
    expect(st.finished).toBe(true);
    expect(st.outcome).toBe('vitoria');
  });

  it('chute no canto oposto ao pulo do goleiro nunca é defendido', () => {
    for (let i = 0; i < 200; i++) expect(resolveKick(3, 2, 80, 90, createRng(i))).not.toBe('defesa');
  });
});

describe('pênaltis: jogo completo', () => {
  const opp = listOpponents(catalog)[0]!;

  it('disputa vai até o fim, alterna batedores e paga moedas só na vitória', () => {
    let wins = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const ctx = makeCtx();
      const s0 = game.penaltyStart(newGame(), opp.id, seed, ctx);
      const { state, last } = playOut(s0, ctx);
      expect(state.penalty!.pending).toBeNull();
      expect(last.status.finished).toBe(true);
      const sides = last.session.kicks.map((x) => x.side);
      sides.forEach((side, i) => expect(side).toBe(i % 2 === 0 ? 'casa' : 'fora'));
      const gained = state.wallet.balance - s0.wallet.balance;
      if (last.status.outcome === 'vitoria') {
        wins++;
        expect(gained).toBe(PENALTY_RULES.winCoins);
      } else expect(gained).toBe(0);
      expect(verifyLedger(state.wallet).ok).toBe(true);
    }
    expect(wins).toBeGreaterThan(0);
  });

  it('o mesmo seed dá o mesmo resultado (fechar o app não muda a cobrança)', () => {
    const ctx = makeCtx();
    const s0 = game.penaltyStart(newGame(), opp.id, 777, ctx);
    const a = game.penaltyKick(s0, s0.penalty!.pending!.id, 1, ctx).result.kick;
    const b = game.penaltyKick(s0, s0.penalty!.pending!.id, 1, ctx).result.kick;
    expect(a).toEqual(b);
  });

  it('limite de vitórias premiadas por dia', () => {
    const ctx = makeCtx();
    let s = newGame();
    let paid = 0;
    for (let seed = 1; seed <= 60 && paid < PENALTY_RULES.rewardedWinsPerDay + 2; seed++) {
      const before = s.wallet.balance;
      const r = playOut(game.penaltyStart(s, opp.id, seed, ctx), ctx);
      s = r.state;
      if (s.wallet.balance > before) paid++;
      if (r.last.status.outcome === 'vitoria' && s.wallet.balance === before) break;
    }
    expect(s.penalty!.rewardedToday).toBe(PENALTY_RULES.rewardedWinsPerDay);
  });

  it('bloqueia escolhas inválidas, disputa errada e começar outra conta como derrota', () => {
    const ctx = makeCtx();
    const s0 = game.penaltyStart(newGame(), opp.id, 5, ctx);
    const id = s0.penalty!.pending!.id;
    expect(code(() => game.penaltyKick(s0, id, 9, ctx))).toBe('VALOR_INVALIDO');
    expect(code(() => game.penaltyKick(s0, 'outra', 1, ctx))).toBe('PENALTI_INVALIDO');
    const s1 = game.penaltyKick(s0, id, 1, ctx).state;
    expect(code(() => game.penaltyKick(s1, id, 4, ctx))).toBe('VALOR_INVALIDO'); // defesa só aceita 0, 1 ou 2
    const s2 = game.penaltyStart(s1, opp.id, 6, ctx);
    expect(s2.penalty!.played).toBe(1);
    expect(s2.penalty!.wins).toBe(0);
    expect(s2.penalty!.pending!.id).not.toBe(id);
  });
});
