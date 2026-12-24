/**
 * Integração PREPARADA para uma API esportiva licenciada.
 *
 * Nenhuma API real está conectada nesta versão. Para conectar:
 * 1. Contrate uma fonte com licença de uso de nomes/dados de atletas (e, se houver, imagens).
 * 2. Implemente `LicensedPlayerProvider` no servidor (Edge Function `sync-players`),
 *    guardando a chave da API como secret do Supabase — NUNCA no frontend.
 * 3. O mapeamento abaixo converte o formato da fonte para o catálogo do jogo,
 *    recalculando overall/raridade/valor pelas regras do CRAQUES FC.
 */
import { computeOverall } from '../positions.ts';
import { rarityFromOverall } from '../rarity.ts';
import { marketValue } from '../economy.ts';
import { hashString } from '../rng.ts';
import type { Attributes, CatalogPlayer, PlayerCategory, Position, Region } from '../types.ts';

/** Formato neutro que o adaptador de cada fornecedor deve produzir. */
export interface ProviderPlayer {
  externalId: string;
  fullName: string;
  nationalityCode: string;
  teamName: string;
  leagueName: string;
  region: Region;
  position: Position;
  age: number;
  attributes: Attributes;
  potential?: number;
  retired?: boolean;
  /** data em que a fonte atualizou o registro (ISO) */
  updatedAt: string;
}

export interface LicensedPlayerProvider {
  readonly name: string;
  /** texto da licença/atribuição exigido pela fonte */
  readonly attribution: string;
  fetchPage(cursor?: string): Promise<{ players: ProviderPlayer[]; nextCursor?: string }>;
}

export function mapProviderPlayer(p: ProviderPlayer, providerName: string): CatalogPlayer {
  const overall = computeOverall(p.position, p.attributes);
  const h = hashString(p.externalId);
  const category: PlayerCategory = p.retired ? 'historico' : 'atual';
  return {
    id: `api-${providerName}-${p.externalId}`.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
    name: p.fullName,
    nationality: p.nationalityCode.toUpperCase(),
    club: p.teamName,
    league: p.leagueName,
    region: p.region,
    position: p.position,
    age: p.age,
    overall,
    potential: Math.max(overall, Math.min(99, p.potential ?? overall)),
    attributes: p.attributes,
    rarity: rarityFromOverall(overall),
    marketValue: marketValue(overall, p.position, p.age),
    category,
    source: 'api',
    look: { skin: h % 6, hair: (h >> 3) % 7, hairColor: (h >> 6) % 5, beard: (h >> 9) % 4 === 0 ? 1 : 0, kit: ['#1e3a8a', '#ffffff'] },
  };
}
