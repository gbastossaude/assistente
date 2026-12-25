/**
 * Pacotes de figurinhas.
 * - Ganhos em atividades (vitórias, missões, conquistas, coleções) ou comprados com as moedas
 *   do jogo. Moedas não são vendidas: nunca há dinheiro real envolvido.
 * - Cada pacote dá jogadores do seu nível (Bronze → Comum, Prata → Raro, Ouro → Épico,
 *   Lendário → Lendário). Com sorte, uma carta vem um nível acima. As chances aparecem no app.
 */
import type { Rng } from './rng.ts';
import type { Reward } from './progression.ts';
import type { Catalog } from './catalog/index.ts';
import type { CatalogPlayer, PackType, Rarity } from './types.ts';

export interface PackDefinition {
  type: PackType;
  name: string;
  cards: number;
  /**
   * preço em moedas do jogo (nunca em dinheiro real). Fica ACIMA da revenda média das cartas:
   * comprar pacote para revender dá prejuízo na média, então não vira fábrica de moedas.
   */
  price: number;
  /** nível do pacote: toda carta é desta raridade, a não ser que venha a sorte */
  base: Rarity;
  /** chance, em cada carta, de vir um nível acima (no Lendário: uma lenda histórica) */
  luck: number;
  /** o que vem com sorte */
  luckLabel: string;
  /** probabilidades por raridade (somam 1), derivadas de base e luck, para mostrar no app */
  odds: Record<Rarity, number>;
}

const ORDER: Rarity[] = ['comum', 'raro', 'epico', 'lendario'];

function def(type: PackType, name: string, cards: number, price: number, base: Rarity, luck: number, luckLabel: string): PackDefinition {
  const odds: Record<Rarity, number> = { comum: 0, raro: 0, epico: 0, lendario: 0 };
  const up = ORDER[ORDER.indexOf(base) + 1];
  if (up) {
    odds[base] = 1 - luck;
    odds[up] = luck;
  } else odds[base] = 1;
  return { type, name, cards, price, base, luck, luckLabel, odds };
}

export const PACKS: Record<PackType, PackDefinition> = {
  bronze: def('bronze', 'Pacote Bronze', 3, 15_000, 'comum', 0.15, 'um Raro'),
  prata: def('prata', 'Pacote Prata', 4, 80_000, 'raro', 0.12, 'um Épico'),
  ouro: def('ouro', 'Pacote Ouro', 5, 340_000, 'epico', 0.1, 'um Lendário'),
  lendario: def('lendario', 'Pacote Lendário', 5, 900_000, 'lendario', 0.12, 'uma Lenda do futebol'),
};

/** A carta veio com sorte (acima do nível do pacote)? */
export function isLuckyCard(type: PackType, player: CatalogPlayer): boolean {
  const d = PACKS[type];
  if (ORDER.indexOf(player.rarity) > ORDER.indexOf(d.base)) return true;
  return d.base === 'lendario' && player.category === 'historico';
}

/**
 * Sorteia os jogadores de um pacote (determinístico para um dado RNG).
 * Cada carta é do nível do pacote; com sorte, vem um nível acima.
 */
export function rollPack(type: PackType, catalog: Catalog, rng: Rng): CatalogPlayer[] {
  const d = PACKS[type];
  const pool = catalog.collectible;
  const result: CatalogPlayer[] = [];
  // no Lendário, as lendas históricas são a carta da sorte; no Ouro, as lendas épicas são do nível do pacote
  const baseList = pool.filter((p) => p.rarity === d.base && (d.base !== 'lendario' || p.category !== 'historico'));
  const up = ORDER[ORDER.indexOf(d.base) + 1];
  const luckList = up ? pool.filter((p) => p.rarity === up) : pool.filter((p) => p.rarity === 'lendario' && p.category === 'historico');
  for (let i = 0; i < d.cards; i++) {
    const lucky = rng.next() < d.luck && luckList.length > 0;
    const list = lucky ? luckList : baseList.length ? baseList : pool;
    // evita a mesma carta duas vezes no mesmo pacote
    const fresh = list.filter((p) => !result.includes(p));
    result.push(rng.pick(fresh.length ? fresh : list));
  }
  // revela da menor para a maior (a carta da sorte por último)
  const rank = (p: CatalogPlayer) => ORDER.indexOf(p.rarity) * 2 + (isLuckyCard(type, p) ? 1 : 0);
  return result.sort((a, b) => rank(a) - rank(b) || a.overall - b.overall);
}

/** Texto de um prêmio: "3.000 moedas + Pacote Bronze". */
export function rewardText(r: Reward): string {
  return [r.coins ? `${r.coins.toLocaleString('pt-BR')} moedas` : '', r.pack ? PACKS[r.pack].name : ''].filter(Boolean).join(' + ');
}
