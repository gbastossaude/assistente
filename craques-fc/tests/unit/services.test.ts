import { beforeEach, describe, expect, it } from 'vitest';
import { LocalBackend } from '@/services/local-backend.ts';
import { LocalGuardian, minutesLeft } from '@/services/guardian.ts';
import { readJson, writeJson } from '@/services/storage.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import type { GameState } from '@/domain/types.ts';
import { QUIZ_QUESTIONS } from '@/domain/quiz/bank.ts';
import { IDENTITY, cheapest } from './helpers.ts';

beforeEach(() => localStorage.clear());

describe('LocalBackend (modo demonstração)', () => {
  it('cria, salva e recarrega o clube', async () => {
    const b = new LocalBackend();
    const s = await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    expect(s.wallet.balance).toBe(20000);
    const again = await new LocalBackend().load();
    expect(again?.club.name).toBe(IDENTITY.name);
  });

  it('compra e venda passam pelas regras e mantêm o ledger íntegro', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    const p = cheapest();
    const s1 = await b.buy(p.id, 'req-serv-0001');
    await expect(b.buy(p.id, 'req-serv-0002')).rejects.toThrow(/já está no seu elenco/);
    const card = s1.cards.find((c) => c.playerId === p.id)!;
    const s2 = await b.sell(card.id, 'req-serv-0003');
    expect(verifyLedger(s2.wallet).ok).toBe(true);
    expect(s2.wallet.balance).toBeLessThan(20000);
  });

  it('detecta saldo alterado no navegador', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    const raw = readJson<GameState>('state')!;
    writeJson('state', { ...raw, wallet: { ...raw.wallet, balance: 9_999_999 } });
    const b2 = new LocalBackend();
    await b2.load();
    expect(b2.ledgerOk).toBe(false);
  });

  it('partida: resultado recalculado com o seed guardado; abandono vira W.O.', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    const m1 = await b.startMatch('vila-feliz', 'auto');
    const m2 = await b.startMatch('vila-feliz', 'auto'); // abandona a primeira
    const after = await b.load();
    expect(after!.stats.losses).toBe(1);
    await expect(b.finishMatch(m1.matchId, [])).rejects.toThrow();
    const fin = await b.finishMatch(m2.matchId, []);
    expect(fin.state.stats.played).toBe(2);
    expect(fin.validated).toBe(false);
  });

  it('quiz no aparelho: pergunta sem gabarito e um jogador por rodada', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    for (let i = 1; i <= 5; i++) {
      const q = await b.quizNext('ciencias', 'facil');
      expect(q.question.subject).toBe('ciencias');
      expect(q.question).not.toHaveProperty('answer');
      const right = QUIZ_QUESTIONS.find((x) => x.id === q.question.id)!.answer;
      const r = await b.quizAnswer(q.attemptId, right);
      expect(r.result.correct).toBe(true);
      expect(r.state.cards.length).toBe(i < 5 ? 18 : 19);
    }
  });

  it('LGPD: apaga todos os dados do aparelho', async () => {
    const b = new LocalBackend();
    await b.createClub({ nickname: 'Gui', identity: IDENTITY });
    await b.deleteAllData();
    expect(await new LocalBackend().load()).toBeNull();
  });
});

describe('Responsável (PIN dos pais)', () => {
  it('PIN com hash, verificação e bloqueio após 5 erros', async () => {
    const g = new LocalGuardian();
    await g.setup({ pin: '4821', consentVersion: 'v1', dailyLimitMinutes: 60 });
    expect(JSON.stringify(localStorage)).not.toContain('4821');
    expect(await g.verifyPin('4821')).toBe(true);
    for (let i = 0; i < 5; i++) await g.verifyPin('0000');
    await expect(g.verifyPin('4821')).rejects.toThrow(/Aguarde/);
  });

  it('quiz sempre liberado por padrão; mudar exige o PIN', async () => {
    const g = new LocalGuardian();
    await g.setup({ pin: '1357', consentVersion: 'v1', dailyLimitMinutes: 60 });
    expect((await g.get()).quizAlwaysOpen).toBe(true);
    expect(await g.setQuizAlwaysOpen('0000', false)).toBe(false);
    expect((await g.get()).quizAlwaysOpen).toBe(true);
    expect(await g.setQuizAlwaysOpen('1357', false)).toBe(true);
    expect((await g.get()).quizAlwaysOpen).toBe(false);
  });

  it('mudar limite e liberar tempo exigem o PIN', async () => {
    const g = new LocalGuardian();
    await g.setup({ pin: '1357', consentVersion: 'v1', dailyLimitMinutes: 60 });
    expect(await g.setDailyLimit('0000', 0)).toBe(false);
    expect((await g.get()).dailyLimitMinutes).toBe(60);
    expect(await g.setDailyLimit('1357', 30)).toBe(true);
    expect(await g.extendToday('1357', 15)).toBe(true);
    const s = await g.get();
    expect(s.dailyLimitMinutes).toBe(30);
    expect(minutesLeft(s)).toBe(45);
  });

  it('uso soma no máximo 120 s por vez', async () => {
    const g = new LocalGuardian();
    await g.setup({ pin: '1357', consentVersion: 'v1', dailyLimitMinutes: 60 });
    const s = await g.addUsage(100000);
    expect(s.usedTodaySeconds).toBe(120);
  });
});
