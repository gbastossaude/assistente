/**
 * Adversários fictícios (montados a partir dos clubes do catálogo demo).
 */
import { DEMO_CLUBS } from './catalog/demo-catalog.ts';
import type { Catalog } from './catalog/index.ts';
import type { Difficulty } from './economy.ts';
import { autoLineup, computeChemistry, getFormation, resolveCards } from './squad.ts';
import type { OwnedCard, Strategy } from './types.ts';
import type { TeamSnapshot } from './match/engine.ts';

export interface Opponent {
  id: string;
  name: string;
  kit: [string, string];
  overall: number;
  difficulty: Difficulty;
  formationId: string;
  strategy: Strategy;
}

const FORMATION_BY_TIER = ['4-3-3', '4-2-3-1', '4-4-2', '5-3-2', '4-4-2'];
const STRATEGY_BY_TIER: Strategy[] = ['pressao', 'ataque', 'equilibrado', 'defesa', 'equilibrado'];

export function difficultyFor(overall: number): Difficulty {
  if (overall >= 84) return 'lenda';
  if (overall >= 77) return 'dificil';
  if (overall >= 71) return 'medio';
  return 'facil';
}

function opponentCards(clubName: string, catalog: Catalog): OwnedCard[] {
  return catalog.players
    .filter((p) => p.club === clubName && p.category === 'atual')
    .map((p) => ({ id: `opp-${p.id}`, playerId: p.id, origin: 'inicial', acquiredAt: '2026-01-01T00:00:00.000Z', level: 1, xp: 0, pricePaid: 0 }));
}

export function listOpponents(catalog: Catalog): Opponent[] {
  return DEMO_CLUBS.map((c) => {
    const cards = opponentCards(c.name, catalog);
    const formationId = FORMATION_BY_TIER[c.tier]!;
    const lineup = autoLineup(formationId, cards, catalog);
    const ids = lineup.starters.filter((x): x is string => !!x);
    const overall = Math.round(
      ids.reduce((acc, id) => acc + catalog.require(cards.find((k) => k.id === id)!.playerId).overall, 0) / Math.max(1, ids.length),
    );
    return { id: c.id, name: c.name, kit: c.kit, overall, difficulty: difficultyFor(overall), formationId, strategy: STRATEGY_BY_TIER[c.tier]! };
  }).sort((a, b) => a.overall - b.overall);
}

export function getOpponent(id: string, catalog: Catalog): Opponent | undefined {
  return listOpponents(catalog).find((o) => o.id === id);
}

/** Snapshot do adversário para o motor de partida. */
export function opponentSnapshot(opp: Opponent, catalog: Catalog): TeamSnapshot {
  const club = DEMO_CLUBS.find((c) => c.id === opp.id)!;
  const cards = opponentCards(club.name, catalog);
  const lineup = autoLineup(opp.formationId, cards, catalog);
  const formation = getFormation(opp.formationId);
  const toSnap = (cardId: string) => {
    const card = cards.find((c) => c.id === cardId)!;
    const p = catalog.require(card.playerId);
    return { cardId, name: p.name, position: p.position, overall: p.overall, attributes: p.attributes };
  };
  return {
    name: opp.name,
    formationId: formation.id,
    strategy: opp.strategy,
    chemistry: computeChemistry(lineup, resolveCards(cards, catalog)).total,
    starters: lineup.starters.map((id) => toSnap(id!)),
    bench: lineup.bench.map(toSnap),
  };
}
