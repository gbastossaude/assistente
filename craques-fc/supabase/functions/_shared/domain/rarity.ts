import type { Rarity } from './types.ts';

/** Faixas oficiais de raridade do CRAQUES FC (overall). */
export const RARITY_RANGES: Record<Rarity, { min: number; max: number }> = {
  comum: { min: 65, max: 74 },
  raro: { min: 75, max: 84 },
  epico: { min: 85, max: 91 },
  lendario: { min: 92, max: 99 },
};

export const RARITY_ORDER: Rarity[] = ['comum', 'raro', 'epico', 'lendario'];

export const RARITY_LABEL: Record<Rarity, string> = {
  comum: 'Comum',
  raro: 'Raro',
  epico: 'Épico',
  lendario: 'Lendário',
};

/**
 * Raridade a partir do overall. Abaixo de 65 (jovens da academia) a carta é "comum".
 */
export function rarityFromOverall(overall: number): Rarity {
  if (overall >= RARITY_RANGES.lendario.min) return 'lendario';
  if (overall >= RARITY_RANGES.epico.min) return 'epico';
  if (overall >= RARITY_RANGES.raro.min) return 'raro';
  return 'comum';
}

export function rarityRank(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}
