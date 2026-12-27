import { getDemoCatalog } from './demo-catalog.ts';
import { getRealPlayers } from './real-catalog.ts';
import type { CatalogPlayer } from '../types.ts';

export * from './demo-catalog.ts';
export * from './real-catalog.ts';
export * from './csv-import.ts';
export * from './provider.ts';

/** À venda no Mercado: os atuais e todos os jogadores reais, inclusive as lendas. Lendas fictícias só saem em prêmios. */
export function isForSale(p: CatalogPlayer): boolean {
  return p.category === 'atual' || (p.category === 'historico' && p.source === 'real');
}

/** Índice do catálogo por id. */
export class Catalog {
  readonly players: CatalogPlayer[];
  private readonly byId: Map<string, CatalogPlayer>;
  constructor(players: CatalogPlayer[]) {
    this.players = players;
    this.byId = new Map(players.map((p) => [p.id, p]));
  }
  get(id: string): CatalogPlayer | undefined {
    return this.byId.get(id);
  }
  require(id: string): CatalogPlayer {
    const p = this.byId.get(id);
    if (!p) throw new Error(`Jogador ${id} não existe no catálogo`);
    return p;
  }
  /** jogadores colecionáveis no álbum (atuais + históricos) */
  get collectible(): CatalogPlayer[] {
    return this.players.filter((p) => p.category !== 'academia');
  }
  /** jogadores à venda no mercado */
  get market(): CatalogPlayer[] {
    return this.players.filter(isForSale);
  }
  /** mescla jogadores importados (CSV/API) sobre o catálogo atual */
  merge(extra: CatalogPlayer[]): Catalog {
    const map = new Map(this.players.map((p) => [p.id, p]));
    for (const p of extra) map.set(p.id, p);
    return new Catalog([...map.values()]);
  }
}

let demo: Catalog | null = null;
/**
 * Catálogo do jogo: fictícios + jogadores reais. Os reais vêm DEPOIS, para não mudar a
 * numeração do álbum nem os jogadores já salvos.
 */
export function demoCatalog(): Catalog {
  if (!demo) demo = new Catalog([...getDemoCatalog(), ...getRealPlayers()]);
  return demo;
}
