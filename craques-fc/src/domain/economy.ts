import type { MatchOutcome, PackType, Position, Rarity } from './types.ts';

/**
 * Parâmetros da economia fictícia.
 */
export const ECONOMY = {
  initialCoins: 20_000,
  initialSquadSize: 18,
  maxSquadSize: 30,
  /** mínimo de cartas no elenco (11 titulares + 3 reservas) */
  minSquadSize: 14,
  maxBench: 7,
  /** venda: percentual do valor de mercado */
  sellRate: 0.7,
  /** troca de repetida por moedas, por raridade */
  duplicateCoins: { comum: 150, raro: 400, epico: 1_200, lendario: 4_000 } satisfies Record<Rarity, number>,
  /** XP dado à carta ao usar uma repetida como evolução */
  duplicateXp: { comum: 60, raro: 120, epico: 250, lendario: 500 } satisfies Record<Rarity, number>,
} as const;

export type Difficulty = 'facil' | 'medio' | 'dificil' | 'lenda';

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
  lenda: 'Lenda',
};

/** Prêmio em moedas por resultado e dificuldade do adversário. */
export const MATCH_REWARDS: Record<Difficulty, Record<MatchOutcome, number>> = {
  facil: { vitoria: 800, empate: 400, derrota: 200 },
  medio: { vitoria: 1_200, empate: 600, derrota: 300 },
  dificil: { vitoria: 1_800, empate: 900, derrota: 400 },
  lenda: { vitoria: 2_600, empate: 1_300, derrota: 500 },
};

/** XP por resultado (cartas que jogaram e clube). */
export const MATCH_XP: Record<MatchOutcome, number> = { vitoria: 40, empate: 25, derrota: 15 };
/** bônus por gol marcado */
export const GOAL_BONUS = 50;

/** Vitória contra adversário difícil/lenda dá pacote. */
export const WIN_PACK: Partial<Record<Difficulty, PackType>> = { dificil: 'bronze', lenda: 'prata' };

/**
 * Valor de mercado fictício: cresce exponencialmente com o overall.
 * 65 ≈ 1.600 · 75 ≈ 8.600 · 85 ≈ 45.000 · 92 ≈ 143.000 · 99 ≈ 455.000 moedas.
 */
export function marketValue(overall: number, position: Position, age: number): number {
  const base = 1000 * Math.pow(1.18, overall - 62);
  const posFactor = position === 'GOL' ? 0.85 : position === 'ATA' || position === 'PD' || position === 'PE' ? 1.1 : 1;
  const ageFactor = age <= 21 ? 1.15 : age >= 33 ? 0.8 : 1;
  return roundNice(base * posFactor * ageFactor);
}

export function roundNice(value: number): number {
  if (value < 1000) return Math.max(100, Math.round(value / 50) * 50);
  if (value < 10_000) return Math.round(value / 100) * 100;
  if (value < 100_000) return Math.round(value / 500) * 500;
  return Math.round(value / 1000) * 1000;
}

/** Preço de venda de uma carta (70% do valor, +3% por nível acima do 1). */
export function sellPrice(value: number, level: number): number {
  const factor = ECONOMY.sellRate * (1 + 0.03 * Math.max(0, level - 1));
  return roundNice(value * factor);
}

/** XP necessário para passar do nível n para n+1. */
export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 50;
}

/** XP necessário para o CLUBE passar do nível n para n+1. */
export function clubXpForLevel(level: number): number {
  return level * 200;
}

/** Raridade da figurinha ganha quando o clube CHEGA a este nível: quanto mais alto, mais rara. */
export function levelUpRarity(level: number): Rarity {
  if (level >= 10) return 'lendario';
  if (level >= 5) return 'epico';
  return 'raro';
}

export const MAX_CARD_LEVEL = 10;
