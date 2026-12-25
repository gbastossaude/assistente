/**
 * Disputa de pênaltis (minijogo).
 *
 * - 5 cobranças para cada lado; se empatar, morte súbita (até MAX_ROUNDS cobranças por lado).
 * - Na vez de chutar, a criança escolhe um dos 6 cantos; o goleiro adversário tenta adivinhar.
 * - Na vez de defender, a criança escolhe para onde o goleiro dela pula.
 * - Cobradores e goleiros vêm dos elencos (finalização dos batedores, overall dos goleiros).
 * - Cada cobrança é sorteada com um seed salvo no começo da disputa: fechar e abrir o app
 *   não muda o resultado. Começar outra disputa sem terminar a anterior conta como derrota.
 * - Prêmio: moedas por vitória, com limite de vitórias premiadas por dia.
 */
import type { Catalog } from './catalog/index.ts';
import type { Difficulty } from './economy.ts';
import { createRng, type Rng } from './rng.ts';
import type { CompetitionId, OwnedCard } from './types.ts';

/** 0 esquerda-alto · 1 meio-alto · 2 direita-alto · 3 esquerda-baixo · 4 meio-baixo · 5 direita-baixo */
export type ShotZone = 0 | 1 | 2 | 3 | 4 | 5;
/** 0 esquerda · 1 meio · 2 direita */
export type DiveSide = 0 | 1 | 2;
export type KickResult = 'gol' | 'defesa' | 'fora';
export type PenaltyOutcome = 'vitoria' | 'derrota' | 'empate';

export const PENALTY_RULES = {
  rounds: 5,
  maxRounds: 15,
  winCoins: 400,
  rewardedWinsPerDay: 3,
} as const;

export const ZONE_LABEL: Record<ShotZone, string> = {
  0: 'no alto, à esquerda',
  1: 'no alto, no meio',
  2: 'no alto, à direita',
  3: 'embaixo, à esquerda',
  4: 'embaixo, no meio',
  5: 'embaixo, à direita',
};
export const DIVE_LABEL: Record<DiveSide, string> = { 0: 'para a esquerda', 1: 'no meio', 2: 'para a direita' };

/** chance de o goleiro do computador adivinhar o lado do chute */
const AI_KEEPER_GUESS: Record<Difficulty, number> = { facil: 0.22, medio: 0.3, dificil: 0.38, lenda: 0.45 };

export interface PenaltyTaker {
  name: string;
  /** finalização (batedor) ou overall (goleiro) */
  rating: number;
}

export interface PenaltyTeam {
  name: string;
  kit: [string, string];
  takers: PenaltyTaker[];
  keeper: PenaltyTaker;
}

export interface PenaltyKick {
  side: 'casa' | 'fora';
  kicker: string;
  zone: ShotZone;
  dive: DiveSide;
  result: KickResult;
}

export interface PenaltySession {
  id: string;
  startedAt: string;
  opponentId: string;
  difficulty: Difficulty;
  seed: number;
  home: PenaltyTeam;
  away: PenaltyTeam;
  kicks: PenaltyKick[];
  /** desempate de um jogo de campeonato (sem prêmio próprio e sem contar nas disputas avulsas) */
  tie?: CompetitionId;
}

export interface PenaltyState {
  day: string;
  rewardedToday: number;
  played: number;
  wins: number;
  pending: PenaltySession | null;
}

export interface ShootoutStatus {
  homeGoals: number;
  awayGoals: number;
  homeTaken: number;
  awayTaken: number;
  /** quem cobra agora (null quando terminou) */
  next: 'casa' | 'fora' | null;
  finished: boolean;
  outcome: PenaltyOutcome | null;
  suddenDeath: boolean;
}

export function emptyPenaltyState(day: string): PenaltyState {
  return { day, rewardedToday: 0, played: 0, wins: 0, pending: null };
}

export function shootoutStatus(kicks: PenaltyKick[]): ShootoutStatus {
  let homeGoals = 0;
  let awayGoals = 0;
  let homeTaken = 0;
  let awayTaken = 0;
  for (const k of kicks) {
    if (k.side === 'casa') {
      homeTaken++;
      if (k.result === 'gol') homeGoals++;
    } else {
      awayTaken++;
      if (k.result === 'gol') awayGoals++;
    }
  }
  const R = PENALTY_RULES.rounds;
  let finished = false;
  if (homeTaken <= R && awayTaken <= R) {
    // série normal: termina quando um lado não consegue mais alcançar o outro
    const homeLeft = R - homeTaken;
    const awayLeft = R - awayTaken;
    if (homeGoals > awayGoals + awayLeft || awayGoals > homeGoals + homeLeft) finished = true;
    if (homeTaken === R && awayTaken === R && homeGoals !== awayGoals) finished = true;
  } else if (homeTaken === awayTaken && homeGoals !== awayGoals) {
    finished = true; // morte súbita decidida
  }
  if (!finished && homeTaken >= PENALTY_RULES.maxRounds && awayTaken >= PENALTY_RULES.maxRounds) finished = true;
  const outcome: PenaltyOutcome | null = finished ? (homeGoals > awayGoals ? 'vitoria' : homeGoals < awayGoals ? 'derrota' : 'empate') : null;
  return {
    homeGoals,
    awayGoals,
    homeTaken,
    awayTaken,
    next: finished ? null : homeTaken === awayTaken ? 'casa' : 'fora',
    finished,
    outcome,
    suddenDeath: homeTaken > R || awayTaken > R || (homeTaken === R && awayTaken === R),
  };
}

/** Resultado de um chute, dados o canto, o pulo do goleiro e as notas dos dois. */
export function resolveKick(zone: ShotZone, dive: DiveSide, finishing: number, keeper: number, rng: Rng): KickResult {
  const col = zone % 3;
  const high = zone < 3;
  const baseMiss = high ? (col === 1 ? 0.08 : 0.16) : 0.04;
  const miss = Math.max(0.02, baseMiss - (finishing - 70) / 300);
  if (rng.next() < miss) return 'fora';
  if (dive !== col) return 'gol';
  const save = Math.min(0.9, Math.max(0.35, (high ? 0.5 : 0.78) + (keeper - 75) / 120));
  return rng.next() < save ? 'defesa' : 'gol';
}

function kickRng(session: PenaltySession): Rng {
  return createRng((session.seed + session.kicks.length * 7919) >>> 0);
}

function takerFor(team: PenaltyTeam, index: number): PenaltyTaker {
  return team.takers[index % team.takers.length]!;
}

/** Joga a próxima cobrança. `choice` é o canto (se a criança chuta) ou o lado do pulo (se defende). */
export function playKick(session: PenaltySession, choice: number): PenaltyKick {
  const st = shootoutStatus(session.kicks);
  if (st.finished || !st.next) throw new Error('disputa encerrada');
  const rng = kickRng(session);
  if (st.next === 'casa') {
    const zone = choice as ShotZone;
    const col = zone % 3;
    const guess = AI_KEEPER_GUESS[session.difficulty];
    const others = [0, 1, 2].filter((c) => c !== col) as DiveSide[];
    const dive: DiveSide = rng.next() < guess ? (col as DiveSide) : rng.pick(others);
    const kicker = takerFor(session.home, st.homeTaken);
    return { side: 'casa', kicker: kicker.name, zone, dive, result: resolveKick(zone, dive, kicker.rating, session.away.keeper.rating, rng) };
  }
  const dive = choice as DiveSide;
  // computador prefere os cantos de baixo
  const zone = rng.pick<ShotZone>([0, 2, 1, 3, 3, 5, 5, 4, 3, 5]);
  const kicker = takerFor(session.away, st.awayTaken);
  return { side: 'fora', kicker: kicker.name, zone, dive, result: resolveKick(zone, dive, kicker.rating, session.home.keeper.rating, rng) };
}

/** Monta o time de pênaltis a partir de cartas: 5 melhores finalizadores e o melhor goleiro. */
export function penaltyTeam(name: string, kit: [string, string], cards: Pick<OwnedCard, 'playerId' | 'training'>[], catalog: Catalog): PenaltyTeam {
  const players = cards.flatMap((c) => {
    const p = catalog.get(c.playerId);
    if (!p) return [];
    const finalizacao = Math.max(p.attributes.finalizacao, Math.min(99, p.attributes.finalizacao + (c.training?.finalizacao ?? 0)));
    return [{ ...p, attributes: { ...p.attributes, finalizacao } }];
  });
  const takers = players
    .filter((p) => p.position !== 'GOL')
    .sort((a, b) => b.attributes.finalizacao - a.attributes.finalizacao || b.overall - a.overall)
    .slice(0, 5)
    .map((p) => ({ name: p.name, rating: p.attributes.finalizacao }));
  const gk = players.filter((p) => p.position === 'GOL').sort((a, b) => b.overall - a.overall)[0];
  return {
    name,
    kit,
    takers: takers.length ? takers : [{ name: 'Batedor', rating: 60 }],
    keeper: gk ? { name: gk.name, rating: gk.overall } : { name: 'Goleiro improvisado', rating: 55 },
  };
}
