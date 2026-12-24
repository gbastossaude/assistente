/** Linha da tabela public.players → CatalogPlayer (usado pelo app online e pelas Edge Functions). */
import type { CatalogPlayer } from '../types.ts';

export interface PlayerRow {
  id: string;
  name: string;
  nationality: string;
  club: string;
  league: string;
  region: CatalogPlayer['region'];
  position: CatalogPlayer['position'];
  age: number;
  overall: number;
  potential: number;
  velocidade: number;
  finalizacao: number;
  passe: number;
  drible: number;
  defesa: number;
  fisico: number;
  rarity: CatalogPlayer['rarity'];
  market_value: number;
  category: CatalogPlayer['category'];
  source: CatalogPlayer['source'];
  look: CatalogPlayer['look'];
}

export function rowToPlayer(r: PlayerRow): CatalogPlayer {
  return {
    id: r.id,
    name: r.name,
    nationality: r.nationality,
    club: r.club,
    league: r.league,
    region: r.region,
    position: r.position,
    age: r.age,
    overall: r.overall,
    potential: r.potential,
    attributes: { velocidade: r.velocidade, finalizacao: r.finalizacao, passe: r.passe, drible: r.drible, defesa: r.defesa, fisico: r.fisico },
    rarity: r.rarity,
    marketValue: r.market_value,
    category: r.category,
    source: r.source,
    look: r.look,
  };
}
