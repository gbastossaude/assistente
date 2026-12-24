/**
 * Pacotes de figurinhas.
 * - Conquistados SOMENTE por atividades (vitórias, missões, conquistas, coleções).
 * - NÃO podem ser comprados (nem com moedas do jogo, nem com dinheiro real).
 * - As chances são públicas e exibidas no app; cada pacote tem raridade mínima garantida.
 */
import type { Rng } from './rng.ts';
import type { Catalog } from './catalog/index.ts';
import type { CatalogPlayer, PackType, Rarity } from './types.ts';

export interface PackDefinition {
  type: PackType;
  name: string;
  cards: number;
  /** probabilidades por raridade (somam 1) */
  odds: Record<Rarity, number>;
  /** pelo menos uma carta desta raridade ou superior */
  guaranteed: Rarity;
  /** chance de uma carta histórica no lugar de uma lendária/épica */
  legendChance: number;
}

export const PACKS: Record<PackType, PackDefinition> = {
  bronze: { type: 'bronze', name: 'Pacote Bronze', cards: 3, odds: { comum: 0.75, raro: 0.22, epico: 0.03, lendario: 0 }, guaranteed: 'comum', legendChance: 0 },
  prata: { type: 'prata', name: 'Pacote Prata', cards: 4, odds: { comum: 0.5, raro: 0.4, epico: 0.09, lendario: 0.01 }, guaranteed: 'raro', legendChance: 0.02 },
  ouro: { type: 'ouro', name: 'Pacote Ouro', cards: 5, odds: { comum: 0.25, raro: 0.5, epico: 0.2, lendario: 0.05 }, guaranteed: 'epico', legendChance: 0.05 },
  lendario: { type: 'lendario', name: 'Pacote Lendário', cards: 5, odds: { comum: 0, raro: 0.45, epico: 0.4, lendario: 0.15 }, guaranteed: 'lendario', legendChance: 0.25 },
};

const ORDER: Rarity[] = ['comum', 'raro', 'epico', 'lendario'];

/** Sorteia os jogadores de um pacote (determinístico para um dado RNG). */
export function rollPack(type: PackType, catalog: Catalog, rng: Rng): CatalogPlayer[] {
  const def = PACKS[type];
  const pool = catalog.collectible;
  const byRarity = (r: Rarity, historic: boolean) => pool.filter((p) => p.rarity === r && (p.category === 'historico') === historic);
  const result: CatalogPlayer[] = [];
  const pickOne = (rarity: Rarity): CatalogPlayer => {
    const wantLegend = (rarity === 'epico' || rarity === 'lendario') && rng.next() < def.legendChance;
    let list = byRarity(rarity, wantLegend);
    if (list.length === 0) list = byRarity(rarity, false);
    if (list.length === 0) list = pool;
    // evita a mesma carta duas vezes no mesmo pacote
    const fresh = list.filter((p) => !result.includes(p));
    return rng.pick(fresh.length ? fresh : list);
  };
  for (let i = 0; i < def.cards; i++) {
    const rarity = rng.weighted(ORDER, (r) => def.odds[r]);
    result.push(pickOne(rarity));
  }
  const minRank = ORDER.indexOf(def.guaranteed);
  if (!result.some((p) => ORDER.indexOf(p.rarity) >= minRank)) {
    result[result.length - 1] = pickOne(def.guaranteed);
  }
  // revela da menor para a maior raridade (a melhor carta por último)
  return result.sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity) || a.overall - b.overall);
}
