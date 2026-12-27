import { describe, expect, it } from 'vitest';
import { createRng } from '@/domain/rng.ts';
import { RARITY_RANGES, rarityFromOverall } from '@/domain/rarity.ts';
import { STARTER_PLAYER_IDS } from '@/domain/catalog/demo-catalog.ts';
import { FAMOUS_IDS, nationInfo } from '@/domain/catalog/real-catalog.ts';
import { REAL_LOOKS } from '@/domain/catalog/real-looks.ts';
import { buildCollections } from '@/domain/progression.ts';
import { parsePlayersCsv, CSV_HEADER } from '@/domain/catalog/csv-import.ts';
import { postEntry, verifyLedger } from '@/domain/ledger.ts';
import { PACKS, isLuckyCard, rollPack } from '@/domain/packs.ts';
import { ECONOMY, clubXpForLevel, sellPrice, marketValue } from '@/domain/economy.ts';
import { autoLineup, computeChemistry, resolveCards, validateLineup, teamOverall } from '@/domain/squad.ts';
import { simulateMatch, createMatch, applyDecision, MAX_SUBS } from '@/domain/match/engine.ts';
import { listOpponents, opponentSnapshot } from '@/domain/opponents.ts';
import * as game from '@/domain/game.ts';
import { isGameError } from '@/domain/errors.ts';
import { swapLocations } from '@/screens/Lineup.tsx';
import { catalog, cheapest, makeCtx, newGame } from './helpers.ts';

const expectCode = (fn: () => unknown, code: string) => {
  try {
    fn();
  } catch (e) {
    expect(isGameError(e) && e.code).toBe(code);
    return;
  }
  throw new Error(`esperava erro ${code}`);
};

describe('rng', () => {
  it('é determinístico pelo seed e pode ser retomado', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(seqA);
    const c = createRng(42);
    c.next();
    const d = createRng(c.state());
    expect(d.next()).toBe(seqA[1]);
  });
});

describe('raridade e catálogo demo', () => {
  it('faixas de overall', () => {
    expect(rarityFromOverall(65)).toBe('comum');
    expect(rarityFromOverall(74)).toBe('comum');
    expect(rarityFromOverall(75)).toBe('raro');
    expect(rarityFromOverall(85)).toBe('epico');
    expect(rarityFromOverall(92)).toBe('lendario');
    expect(RARITY_RANGES.lendario.max).toBe(99);
  });

  it('catálogo: fictícios marcados como demo e reais marcados como real', () => {
    expect(catalog.players.length).toBeGreaterThan(500);
    expect(catalog.players.every((p) => p.source === 'demo' || p.source === 'real')).toBe(true);
    expect(catalog.players.every((p) => p.rarity === rarityFromOverall(p.overall))).toBe(true);
    expect(new Set(catalog.players.map((p) => p.id)).size).toBe(catalog.players.length);
  });

  it('jogadores reais: sem clube real, overall estimado batendo com a tabela e ordem preservada', () => {
    const real = catalog.players.filter((p) => p.source === 'real');
    expect(real.length).toBeGreaterThanOrEqual(160);
    const fla = real.filter((p) => p.club === 'Flamengo');
    expect(fla.length).toBe(25);
    expect(catalog.require('real-fla-giorgian-de-arrascaeta').overall).toBe(85);
    expect(fla.every((p) => catalog.market.includes(p))).toBe(true);
    // Brasileirão e Libertadores: elencos de referência, todos à venda e com seleção conhecida
    const ref = real.filter((p) => p.league.includes('referência'));
    expect(ref.length).toBeGreaterThan(250);
    expect(new Set(ref.filter((p) => p.league.startsWith('Brasileirão')).map((p) => p.club)).size).toBe(20);
    expect(ref.every((p) => catalog.market.includes(p))).toBe(true);
    expect(catalog.require('real-pal-raphael-veiga').club).toBe('Palmeiras');
    expect(catalog.require('real-riv-franco-armani').league).toContain('Libertadores');
    // os fictícios vêm antes: a numeração do álbum e os jogadores salvos não mudam
    const firstReal = catalog.players.findIndex((p) => p.source === 'real');
    expect(catalog.players.slice(firstReal).every((p) => p.source === 'real')).toBe(true);
    expect(catalog.players.slice(0, firstReal).every((p) => p.source === 'demo')).toBe(true);
    for (const p of real) {
      expect(p.club.length).toBeGreaterThan(2);
      expect(p.category === 'historico').toBe(['Lendas Reais', 'Lendas do Mundo', 'Ídolos do Futebol'].includes(p.club));
      expect(nationInfo(p.nationality)).toBeDefined();
    }
    expect(catalog.require('real-vinicius-jr').overall).toBe(91);
    expect(catalog.require('lenda-real-pele').overall).toBe(97);
    expect(catalog.require('lenda-real-pele').rarity).toBe('lendario');
    // jogadores reais, inclusive lendas, estão no mercado; lendas fictícias e academia não
    expect(catalog.market.some((p) => p.id === 'real-kylian-mbappe')).toBe(true);
    expect(catalog.market.some((p) => p.id === 'lenda-real-pele')).toBe(true);
    expect(real.every((p) => catalog.market.includes(p))).toBe(true);
    expect(catalog.market.some((p) => p.source === 'demo' && p.category !== 'atual')).toBe(false);
  });

  it('coleções separadas para as estrelas reais e as lendas reais', () => {
    const cols = buildCollections(catalog);
    const stars = cols.find((c) => c.id === 'col-estrelas-do-mundo')!;
    const realLegends = cols.find((c) => c.id === 'col-lendas-reais')!;
    const fictional = cols.find((c) => c.id === 'col-lendas')!;
    expect(stars.playerIds.every((id) => catalog.require(id).source === 'real')).toBe(true);
    expect(realLegends.playerIds.every((id) => catalog.require(id).category === 'historico')).toBe(true);
    expect(fictional.playerIds.every((id) => catalog.require(id).source === 'demo')).toBe(true);
  });

  it('mais craques e lendas do mundo em coleções próprias, sem mudar as antigas', () => {
    const cols = new Map(buildCollections(catalog).map((c) => [c.id, c.playerIds.length]));
    expect(cols.get('col-estrelas-do-mundo')).toBe(65);
    expect(cols.get('col-lendas-reais')).toBe(70);
    expect(cols.get('col-craques-da-europa')).toBeGreaterThan(100);
    expect(cols.get('col-craques-das-americas')).toBeGreaterThan(60);
    expect(cols.get('col-craques-da-africa-e-da-asia')).toBeGreaterThan(45);
    expect(cols.get('col-lendas-do-mundo')).toBeGreaterThan(110);
    for (const id of ['lenda-real-pele', 'lenda-real-zico', 'lenda-real-diego-maradona']) {
      expect(catalog.require(id).rarity).toBe('lendario');
    }
    expect(catalog.market.some((p) => p.id === 'real-mundo-michael-olise')).toBe(true);
    expect(catalog.market.some((p) => p.id === 'lenda-mundo-lev-yashin')).toBe(true);
    expect(cols.get('col-lendas-do-mundo')).toBe(119);
    expect(cols.get('col-idolos-do-futebol')).toBe(155);
    // ninguém repetido: mesmo nome só para pessoas diferentes (outra seleção ou outra posição)
    const keys = catalog.players.filter((p) => p.source === 'real').map((p) => `${p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}|${p.nationality}|${p.position}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('craques famosos em destaque: existem, são reais e dá para contratar o Messi com saldo', () => {
    expect(new Set(FAMOUS_IDS).size).toBe(FAMOUS_IDS.length);
    for (const id of FAMOUS_IDS) expect(catalog.require(id).source).toBe('real');
    expect(catalog.require('lenda-real-luis-suarez')).toMatchObject({ nationality: 'URU', name: 'Luis Suárez' });
    const ctx = makeCtx();
    const s = newGame(ctx);
    const messi = catalog.require('lenda-real-lionel-messi');
    expectCode(() => game.buyPlayer(s, messi.id, 'req-messi-1', ctx), 'SALDO_INSUFICIENTE');
    const rich = { ...s, wallet: { ...s.wallet, balance: messi.marketValue } };
    const after = game.buyPlayer(rich, messi.id, 'req-messi-1', ctx);
    expect(after.wallet.balance).toBe(0);
    expect(after.cards.at(-1)!.playerId).toBe(messi.id);
    const fictional = catalog.players.find((p) => p.source === 'demo' && p.category === 'historico')!;
    expectCode(() => game.buyPlayer(rich, fictional.id, 'req-messi-2', ctx), 'INDISPONIVEL_NO_MERCADO');
  });

  it('aparência definida à mão: todo id existe e os grupos famosos estão completos', () => {
    for (const [id, look] of REAL_LOOKS) {
      const { kit: _kit, ...rest } = catalog.require(id).look;
      expect(rest).toEqual(look);
    }
    const famous = catalog.players.filter((p) => p.source === 'real' && !p.league.includes('referência'));
    expect(famous.filter((p) => !REAL_LOOKS.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(catalog.players.filter((p) => p.club === 'Flamengo' && !REAL_LOOKS.has(p.id))).toEqual([]);
  });

  it('elenco inicial: 18 jogadores com média perto de 65', () => {
    const starters = STARTER_PLAYER_IDS.map((id) => catalog.require(id));
    expect(starters).toHaveLength(18);
    const avg = starters.reduce((a, p) => a + p.overall, 0) / starters.length;
    expect(avg).toBeGreaterThan(63);
    expect(avg).toBeLessThan(67);
  });

  it('valor de mercado cresce com o overall', () => {
    expect(marketValue(90, 'ATA', 25)).toBeGreaterThan(marketValue(70, 'ATA', 25));
    expect(marketValue(80, 'ATA', 20)).toBeGreaterThan(marketValue(80, 'ATA', 34));
  });
});

describe('importação CSV', () => {
  const header = CSV_HEADER.join(',');
  it('importa linhas válidas e recalcula overall/raridade', () => {
    const r = parsePlayersCsv(`${header}\nx-1,Fulano Teste,BRA,Clube X,Liga X,brasil,ATA,22,80,85,70,78,30,75,88,atual`);
    expect(r.errors).toEqual([]);
    expect(r.players).toHaveLength(1);
    expect(r.players[0]!.source).toBe('csv');
    expect(r.players[0]!.rarity).toBe(rarityFromOverall(r.players[0]!.overall));
  });
  it('aponta a linha com erro', () => {
    const r = parsePlayersCsv(`${header}\nx-2,Ciclano,BRA,Clube X,Liga X,brasil,XYZ,22,80,85,70,78,30,75,88,atual`);
    expect(r.players).toHaveLength(0);
    expect(r.errors[0]!.line).toBe(2);
  });
});

describe('ledger (livro-razão)', () => {
  const at = '2026-12-24T00:00:00Z';
  it('não permite saldo negativo nem valor zero', () => {
    const w = postEntry({ balance: 0, ledger: [] }, { id: 'a', at, amount: 100, kind: 'inicial', description: 'x' });
    expect(w.balance).toBe(100);
    expectCode(() => postEntry(w, { id: 'b', at, amount: -101, kind: 'compra', description: 'x' }), 'SALDO_INSUFICIENTE');
    expectCode(() => postEntry(w, { id: 'b', at, amount: 0, kind: 'compra', description: 'x' }), 'VALOR_INVALIDO');
    expectCode(() => postEntry(w, { id: 'b', at, amount: 1.5, kind: 'compra', description: 'x' }), 'VALOR_INVALIDO');
  });
  it('detecta alteração do saldo ou de um lançamento', () => {
    let w = postEntry({ balance: 0, ledger: [] }, { id: 'a', at, amount: 100, kind: 'inicial', description: 'x' });
    w = postEntry(w, { id: 'b', at, amount: -40, kind: 'compra', description: 'y' });
    expect(verifyLedger(w).ok).toBe(true);
    expect(verifyLedger({ ...w, balance: 999999 }).ok).toBe(false);
    const forged = { ...w, ledger: [{ ...w.ledger[0]!, amount: 100000, balanceAfter: 100000 }, w.ledger[1]!] };
    expect(verifyLedger(forged).ok).toBe(false);
  });
});

describe('clube novo', () => {
  it('começa com 20.000 moedas, 18 jogadores, pacote de boas-vindas e ledger', () => {
    const s = newGame();
    expect(s.wallet.balance).toBe(ECONOMY.initialCoins);
    expect(s.cards).toHaveLength(18);
    expect(s.lineup.starters.every(Boolean)).toBe(true);
    expect(s.packs).toHaveLength(1);
    expect(verifyLedger(s.wallet).ok).toBe(true);
    expect(s.missions.map((m) => m.missionId)).toContain('m-quiz');
  });
  it('valida apelido e nome do clube', () => {
    expectCode(() => game.createNewGame({ nickname: 'G', identity: { ...newGame().club, name: 'Time' } }, makeCtx()), 'VALOR_INVALIDO');
  });
});

describe('mercado', () => {
  it('compra: desconta, adiciona ao elenco e ao banco; idempotente', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const p = cheapest();
    const after = game.buyPlayer(s, p.id, 'req-00000001', ctx);
    expect(after.wallet.balance).toBe(s.wallet.balance - p.marketValue);
    expect(after.cards).toHaveLength(19);
    expectCode(() => game.buyPlayer(after, cheapest([p.id]).id, 'req-00000001', ctx), 'REQUISICAO_DUPLICADA');
    expectCode(() => game.buyPlayer(after, p.id, 'req-00000002', ctx), 'JOGADOR_JA_NO_ELENCO');
    expect(verifyLedger(after.wallet).ok).toBe(true);
  });

  it('não compra sem saldo, nem jogador da academia/inexistente', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const top = [...catalog.market].sort((a, b) => b.marketValue - a.marketValue)[0]!;
    expect(top.marketValue).toBeGreaterThan(s.wallet.balance);
    expectCode(() => game.buyPlayer(s, top.id, 'req-00000003', ctx), 'SALDO_INSUFICIENTE');
    expectCode(() => game.buyPlayer(s, 'acad-01', 'req-00000004', ctx), 'INDISPONIVEL_NO_MERCADO');
    expectCode(() => game.buyPlayer(s, 'nao-existe', 'req-00000005', ctx), 'JOGADOR_INEXISTENTE');
  });

  it('venda: bloqueia titular e carta inexistente; credita 70% do valor', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    expectCode(() => game.sellCard(s, s.lineup.starters[0]!, 'req-00000006', ctx), 'CARTA_NA_ESCALACAO');
    expectCode(() => game.sellCard(s, 'carta-fake', 'req-00000007', ctx), 'CARTA_INEXISTENTE');
    const card = s.cards.find((c) => c.id === s.lineup.bench[0])!;
    const after = game.sellCard(s, card.id, 'req-00000008', ctx);
    expect(after.wallet.balance).toBe(s.wallet.balance + sellPrice(catalog.require(card.playerId).marketValue, card.level));
    expect(after.lineup.bench).not.toContain(card.id);
  });

  it('respeita o elenco mínimo', () => {
    const ctx = makeCtx();
    let s = newGame(ctx);
    let i = 0;
    const sellable = () => s.cards.filter((c) => !s.lineup.starters.includes(c.id));
    while (s.cards.length > ECONOMY.minSquadSize) s = game.sellCard(s, sellable()[0]!.id, `req-min-${i++}`, ctx);
    expectCode(() => game.sellCard(s, sellable()[0]!.id, 'req-min-x', ctx), 'ELENCO_MINIMO');
  });
});

describe('escalação', () => {
  it('autoescalação preenche 11, química entre 0 e 100', () => {
    const s = newGame();
    const resolved = resolveCards(s.cards, catalog);
    const chem = computeChemistry(s.lineup, resolved);
    expect(chem.total).toBeGreaterThanOrEqual(0);
    expect(chem.total).toBeLessThanOrEqual(100);
    expect(teamOverall(s.lineup, resolved)).toBeGreaterThan(55);
  });

  it('rejeita jogador repetido e capitão fora do time', () => {
    const s = newGame();
    expectCode(() => validateLineup({ ...s.lineup, starters: [s.lineup.starters[0]!, ...s.lineup.starters.slice(0, 10)] }, s.cards), 'ESCALACAO_INVALIDA');
    expectCode(() => validateLineup({ ...s.lineup, captainId: s.lineup.bench[0]! }, s.cards), 'ESCALACAO_INVALIDA');
  });

  it('trocar titular com reserva mantém todos os jogadores', () => {
    const s = newGame();
    const next = swapLocations(s.lineup, { kind: 'slot', index: 3 }, { kind: 'bench', index: 0 });
    expect(next.starters[3]).toBe(s.lineup.bench[0]);
    expect(next.bench[0]).toBe(s.lineup.starters[3]);
    expect(() => validateLineup(next, s.cards)).not.toThrow();
  });

  it('mudar formação e salvar avança a missão', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const lu = autoLineup('4-4-2', s.cards, catalog);
    const after = game.saveLineup(s, lu, ctx);
    expect(after.lineup.formationId).toBe('4-4-2');
    expect(after.missions.find((m) => m.missionId === 'm-escalacao')!.progress).toBe(1);
  });
});

describe('motor de partida', () => {
  const s = newGame();
  const opp = listOpponents(catalog)[0]!;
  const input = { seed: 777, home: game.buildHomeSnapshot(s, catalog), away: opponentSnapshot(opp, catalog) };

  it('mesmo seed + mesmas decisões = mesmo resultado (validação no servidor)', () => {
    expect(simulateMatch(input)).toEqual(simulateMatch(input));
    const d = [{ minute: 30, type: 'strategy' as const, strategy: 'ataque' as const }];
    expect(simulateMatch(input, d)).toEqual(simulateMatch(input, d));
  });

  it('gera placar, estatísticas e melhor jogador coerentes', () => {
    const r = simulateMatch(input);
    const homeGoals = r.events.filter((e) => e.type === 'gol' && e.side === 'home').length;
    expect(homeGoals).toBe(r.homeGoals);
    expect(r.stats.home.possession + r.stats.away.possession).toBeCloseTo(100, 0);
    expect(r.mvp.name.length).toBeGreaterThan(1);
  });

  it('limita substituições e rejeita decisões fora de hora', () => {
    const m = createMatch(input);
    expect(() => applyDecision(m, { minute: 5, type: 'strategy', strategy: 'ataque' })).toThrow();
    for (let i = 0; i < MAX_SUBS; i++) applyDecision(m, { minute: 0, type: 'sub', outCardId: input.home.starters[i + 1]!.cardId, inCardId: input.home.bench[i]!.cardId });
    expect(() => applyDecision(m, { minute: 0, type: 'sub', outCardId: input.home.starters[7]!.cardId, inCardId: input.home.bench[5]?.cardId ?? 'x' })).toThrow();
    expect(() => simulateMatch(input, [{ minute: 95, type: 'strategy', strategy: 'ataque' }])).toThrow();
  });

  it('resultado aplica prêmio, XP e estatísticas; não duplica', () => {
    const ctx = makeCtx();
    const r = simulateMatch(input);
    const { state: after, levelUps } = game.applyMatchResult(s, { matchId: 'm-1', mode: 'auto', opponentId: opp.id, opponentName: opp.name, difficulty: opp.difficulty, result: r, validated: false }, createRng(1), ctx);
    expect(after.stats.played).toBe(1);
    expect(levelUps).toEqual([]);
    expect(after.wallet.balance).toBe(s.wallet.balance + game.matchCoins(opp.difficulty, r.homeGoals, r.awayGoals));
    expectCode(() => game.applyMatchResult(after, { matchId: 'm-1', mode: 'auto', opponentId: opp.id, opponentName: opp.name, difficulty: opp.difficulty, result: r, validated: false }, createRng(1), ctx), 'REQUISICAO_DUPLICADA');
  });

  it('subir de nível dá uma figurinha da raridade certa', () => {
    const ctx = makeCtx();
    const rarityAt = (level: number) => {
      const base = { ...s, club: { ...s.club, level: level - 1, xp: clubXpForLevel(level - 1) - 15 } };
      const { state: after, levelUps } = game.giveClubXp(base, 15, createRng(level), ctx);
      expect(levelUps).toHaveLength(1);
      expect(levelUps[0]).toMatchObject({ level, isNew: true, duplicate: false });
      expect(after.club).toMatchObject({ level, xp: 0 });
      expect(after.cards).toHaveLength(s.cards.length + 1);
      expect(after.cards.at(-1)).toMatchObject({ playerId: levelUps[0]!.playerId, origin: 'nivel' });
      expect(after.album[levelUps[0]!.playerId]!.total).toBe(1);
      expect(after.history[0]!.text).toContain(`nível ${level}`);
      return catalog.require(levelUps[0]!.playerId).rarity;
    };
    expect([2, 4, 5, 9, 10, 25].map(rarityAt)).toEqual(['raro', 'raro', 'epico', 'epico', 'lendario', 'lendario']);
    expect(game.giveClubXp(s, 199, createRng(1), ctx).levelUps).toEqual([]);
  });

  it('subir de nível com o elenco cheio manda a figurinha para as repetidas', () => {
    const ctx = makeCtx();
    const full = { ...s, cards: Array.from({ length: ECONOMY.maxSquadSize }, (_, i) => s.cards[i] ?? { ...s.cards[0]!, id: `x-${i}` }) };
    const { state: after, levelUps } = game.giveClubXp(full, 600, createRng(5), ctx);
    expect(levelUps.map((l) => l.level)).toEqual([2, 3]);
    expect(levelUps.every((l) => l.duplicate)).toBe(true);
    expect(after.cards).toHaveLength(ECONOMY.maxSquadSize);
    expect(after.album[levelUps[0]!.playerId]!.duplicates).toBe(1);
  });

  it('partida abandonada conta W.O. sem prêmio', () => {
    const after = game.recordAbandonedMatch(s, { matchId: 'm-wo', mode: 'auto', opponentId: opp.id, opponentName: opp.name }, makeCtx());
    expect(after.stats.losses).toBe(1);
    expect(after.wallet.balance).toBe(s.wallet.balance);
    expect(after.matches[0]!.mvpName).toBe('W.O.');
  });
});

describe('pacotes', () => {
  it('cada pacote dá o seu nível e, com sorte, um nível acima', () => {
    const order = ['comum', 'raro', 'epico', 'lendario'];
    const rng = createRng(5);
    for (const def of Object.values(PACKS)) {
      expect(Object.values(def.odds).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
      let total = 0;
      let lucky = 0;
      for (let i = 0; i < 1500; i++) {
        const cards = rollPack(def.type, catalog, rng);
        expect(cards).toHaveLength(def.cards);
        expect(new Set(cards.map((p) => p.id)).size).toBe(cards.length);
        for (const p of cards) {
          total++;
          const diff = order.indexOf(p.rarity) - order.indexOf(def.base);
          if (isLuckyCard(def.type, p)) {
            lucky++;
            if (def.base === 'lendario') expect(p.category).toBe('historico');
            else expect(diff).toBe(1);
          } else {
            expect(diff).toBe(0);
            if (def.base === 'lendario') expect(p.category).not.toBe('historico');
          }
        }
        // a carta da sorte aparece por último
        const firstLucky = cards.findIndex((p) => isLuckyCard(def.type, p));
        if (firstLucky >= 0) expect(cards.slice(firstLucky).every((p) => isLuckyCard(def.type, p))).toBe(true);
      }
      expect(Math.abs(lucky / total - def.luck)).toBeLessThan(0.02);
    }
  });

  it('comprar pacote: desconta o saldo uma vez, sem saldo negativo nem tipo inválido', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const bought = game.buyPack(s, 'bronze', 'req-pack-0001', ctx);
    expect(bought.wallet.balance).toBe(s.wallet.balance - PACKS.bronze.price);
    expect(bought.packs).toHaveLength(s.packs.length + 1);
    expect(bought.packs.at(-1)).toMatchObject({ type: 'bronze', origin: 'Comprado com moedas' });
    expect(verifyLedger(bought.wallet).ok).toBe(true);
    const rich = { ...bought, wallet: { ...bought.wallet, balance: 1_000_000 } };
    expectCode(() => game.buyPack(rich, 'bronze', 'req-pack-0001', ctx), 'REQUISICAO_DUPLICADA');
    expectCode(() => game.buyPack(bought, 'bronze', 'req-pack-0002', ctx), 'SALDO_INSUFICIENTE');
    expectCode(() => game.buyPack(rich, 'toString' as never, 'req-pack-0003', ctx), 'PACOTE_INEXISTENTE');
    const { opened } = game.openPack(bought, bought.packs.at(-1)!.id, createRng(3), ctx);
    expect(opened.players).toHaveLength(PACKS.bronze.cards);
  });

  it('comprar pacote para revender dá prejuízo na média', () => {
    const rng = createRng(77);
    for (const def of Object.values(PACKS)) {
      const n = 3000;
      let resale = 0;
      for (let i = 0; i < n; i++) for (const p of rollPack(def.type, catalog, rng)) resale += sellPrice(p.marketValue, 1);
      expect(resale / n).toBeLessThan(def.price * 0.97);
    }
  });

  it('abrir pacote coloca no álbum e não abre duas vezes', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const { state, opened } = game.openPack(s, s.packs[0]!.id, createRng(9), ctx);
    expect(opened.players).toHaveLength(PACKS.prata.cards);
    for (const p of opened.players) expect(state.album[p.playerId]).toBeDefined();
    expectCode(() => game.openPack(state, s.packs[0]!.id, createRng(9), ctx), 'PACOTE_INEXISTENTE');
  });
});

describe('missões e recompensas', () => {
  it('resgata uma vez só e só quando concluída', () => {
    const ctx = makeCtx();
    let s = newGame(ctx);
    expectCode(() => game.claimMission(s, 'm-escalacao', ctx), 'MISSAO_NAO_CONCLUIDA');
    s = game.saveLineup(s, s.lineup, ctx);
    const after = game.claimMission(s, 'm-escalacao', ctx);
    expect(after.wallet.balance).toBe(s.wallet.balance + 150);
    expectCode(() => game.claimMission(after, 'm-escalacao', ctx), 'RECOMPENSA_JA_RESGATADA');
  });

  it('missões renovam no dia seguinte', () => {
    const ctx = makeCtx();
    const base = newGame(ctx);
    let s = game.saveLineup(base, base.lineup, ctx);
    s = game.refreshDaily(s, new Date('2026-12-26T15:00:00Z'));
    expect(s.missions.every((m) => m.progress === 0 && !m.claimed)).toBe(true);
  });

  it('conquista desbloqueia e é resgatada uma vez', () => {
    const ctx = makeCtx();
    const s = newGame(ctx);
    const won = { ...s, stats: { ...s.stats, wins: 1, played: 1 } };
    const ev = game.evaluateAchievements(won, ctx);
    expect(ev.achievements['primeira-vitoria']).toBeDefined();
    const claimed = game.claimAchievement(ev, 'primeira-vitoria', ctx);
    expect(claimed.packs.length).toBe(s.packs.length + 1);
    expectCode(() => game.claimAchievement(claimed, 'primeira-vitoria', ctx), 'RECOMPENSA_JA_RESGATADA');
  });
});
