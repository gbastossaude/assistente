/**
 * Formações, escalação, química e força do time.
 */
import { positionFit, POSITION_GROUP } from './positions.ts';
import { ECONOMY, MAX_CARD_LEVEL } from './economy.ts';
import { GameError } from './errors.ts';
import type { Catalog } from './catalog/index.ts';
import { ATTRIBUTE_KEYS, type Attributes } from './types.ts';
import type { CatalogPlayer, Lineup, OwnedCard, Position } from './types.ts';

export interface FormationSlot {
  role: Position;
  /** coordenadas no campo (0–100), x = largura, y = profundidade (0 = gol próprio) */
  x: number;
  y: number;
}

export interface Formation {
  id: string;
  name: string;
  /** pesos táticos: equilíbrio ataque/meio/defesa */
  style: { attack: number; midfield: number; defense: number };
  slots: FormationSlot[];
}

const gk: FormationSlot = { role: 'GOL', x: 50, y: 6 };

/** Formações configuráveis: para adicionar uma nova basta incluir aqui (e na tabela formations). */
export const FORMATIONS: Formation[] = [
  {
    id: '4-3-3',
    name: '4-3-3',
    style: { attack: 1.06, midfield: 1, defense: 0.96 },
    slots: [gk, { role: 'LD', x: 85, y: 26 }, { role: 'ZAG', x: 62, y: 22 }, { role: 'ZAG', x: 38, y: 22 }, { role: 'LE', x: 15, y: 26 }, { role: 'MC', x: 72, y: 48 }, { role: 'VOL', x: 50, y: 42 }, { role: 'MC', x: 28, y: 48 }, { role: 'PD', x: 82, y: 74 }, { role: 'ATA', x: 50, y: 82 }, { role: 'PE', x: 18, y: 74 }],
  },
  {
    id: '4-4-2',
    name: '4-4-2',
    style: { attack: 1, midfield: 1, defense: 1 },
    slots: [gk, { role: 'LD', x: 85, y: 26 }, { role: 'ZAG', x: 62, y: 22 }, { role: 'ZAG', x: 38, y: 22 }, { role: 'LE', x: 15, y: 26 }, { role: 'PD', x: 84, y: 52 }, { role: 'MC', x: 60, y: 48 }, { role: 'MC', x: 40, y: 48 }, { role: 'PE', x: 16, y: 52 }, { role: 'ATA', x: 62, y: 80 }, { role: 'ATA', x: 38, y: 80 }],
  },
  {
    id: '3-5-2',
    name: '3-5-2',
    style: { attack: 1.02, midfield: 1.07, defense: 0.93 },
    slots: [gk, { role: 'ZAG', x: 72, y: 22 }, { role: 'ZAG', x: 50, y: 20 }, { role: 'ZAG', x: 28, y: 22 }, { role: 'LD', x: 88, y: 50 }, { role: 'VOL', x: 60, y: 42 }, { role: 'VOL', x: 40, y: 42 }, { role: 'MEI', x: 50, y: 60 }, { role: 'LE', x: 12, y: 50 }, { role: 'ATA', x: 62, y: 80 }, { role: 'ATA', x: 38, y: 80 }],
  },
  {
    id: '4-2-3-1',
    name: '4-2-3-1',
    style: { attack: 1.02, midfield: 1.04, defense: 0.99 },
    slots: [gk, { role: 'LD', x: 85, y: 26 }, { role: 'ZAG', x: 62, y: 22 }, { role: 'ZAG', x: 38, y: 22 }, { role: 'LE', x: 15, y: 26 }, { role: 'VOL', x: 62, y: 42 }, { role: 'VOL', x: 38, y: 42 }, { role: 'PD', x: 82, y: 64 }, { role: 'MEI', x: 50, y: 62 }, { role: 'PE', x: 18, y: 64 }, { role: 'ATA', x: 50, y: 84 }],
  },
  {
    id: '5-3-2',
    name: '5-3-2',
    style: { attack: 0.92, midfield: 0.98, defense: 1.1 },
    slots: [gk, { role: 'LD', x: 90, y: 32 }, { role: 'ZAG', x: 70, y: 22 }, { role: 'ZAG', x: 50, y: 20 }, { role: 'ZAG', x: 30, y: 22 }, { role: 'LE', x: 10, y: 32 }, { role: 'MC', x: 70, y: 50 }, { role: 'VOL', x: 50, y: 44 }, { role: 'MC', x: 30, y: 50 }, { role: 'ATA', x: 62, y: 80 }, { role: 'ATA', x: 38, y: 80 }],
  },
  {
    id: '4-1-2-1-2',
    name: '4-1-2-1-2 (losango)',
    style: { attack: 1.03, midfield: 1.05, defense: 0.95 },
    slots: [gk, { role: 'LD', x: 85, y: 26 }, { role: 'ZAG', x: 62, y: 22 }, { role: 'ZAG', x: 38, y: 22 }, { role: 'LE', x: 15, y: 26 }, { role: 'VOL', x: 50, y: 40 }, { role: 'MC', x: 70, y: 52 }, { role: 'MC', x: 30, y: 52 }, { role: 'MEI', x: 50, y: 64 }, { role: 'ATA', x: 62, y: 82 }, { role: 'ATA', x: 38, y: 82 }],
  },
];

export function getFormation(id: string): Formation {
  const f = FORMATIONS.find((x) => x.id === id);
  if (!f) throw new GameError('FORMACAO_INVALIDA');
  return f;
}

/** Overall efetivo da carta: overall do jogador + 1 por nível acima do 1, limitado ao potencial. */
export function cardOverall(player: CatalogPlayer, card: Pick<OwnedCard, 'level'>): number {
  const bonus = Math.min(card.level, MAX_CARD_LEVEL) - 1;
  return Math.min(Math.max(player.potential, player.overall), player.overall + bonus);
}

/** Atributos que valem em campo: jogador + bônus de nível + treino, no máximo 99. */
export function cardAttributes(player: CatalogPlayer, card: Pick<OwnedCard, 'level' | 'training'>): Attributes {
  const bonus = cardOverall(player, card) - player.overall;
  const out = { ...player.attributes };
  for (const k of ATTRIBUTE_KEYS) out[k] = Math.max(player.attributes[k], Math.min(99, player.attributes[k] + bonus + (card.training?.[k] ?? 0)));
  return out;
}

export interface ResolvedCard {
  card: OwnedCard;
  player: CatalogPlayer;
  overall: number;
}

export function resolveCards(cards: OwnedCard[], catalog: Catalog): Map<string, ResolvedCard> {
  const map = new Map<string, ResolvedCard>();
  for (const card of cards) {
    const player = catalog.get(card.playerId);
    if (player) map.set(card.id, { card, player, overall: cardOverall(player, card) });
  }
  return map;
}

/**
 * Química (0–100):
 * - posição: 60% do total (adaptação de cada titular ao slot)
 * - ligações: 40% (titulares com o mesmo clube ou nacionalidade de outros titulares)
 */
export function computeChemistry(lineup: Lineup, resolved: Map<string, ResolvedCard>): { total: number; perSlot: number[] } {
  const formation = getFormation(lineup.formationId);
  const perSlot: number[] = [];
  const starters = lineup.starters.map((id) => (id ? resolved.get(id) : undefined));
  let sum = 0;
  starters.forEach((rc, i) => {
    if (!rc) {
      perSlot.push(0);
      return;
    }
    const fit = positionFit(rc.player.position, formation.slots[i]!.role);
    let links = 0;
    for (const other of starters) {
      if (!other || other === rc) continue;
      if (other.player.club === rc.player.club) links += 1;
      if (other.player.nationality === rc.player.nationality) links += 0.5;
    }
    const linkScore = Math.min(1, links / 3);
    const slotChem = Math.round((fit * 0.6 + linkScore * 0.4) * 10); // 0..10 por jogador
    perSlot.push(slotChem);
    sum += slotChem;
  });
  return { total: Math.round((sum / 110) * 100), perSlot };
}

/** Overall do time: média dos titulares ajustada pela adaptação à posição. */
export function teamOverall(lineup: Lineup, resolved: Map<string, ResolvedCard>): number {
  const formation = getFormation(lineup.formationId);
  let sum = 0;
  lineup.starters.forEach((id, i) => {
    const rc = id ? resolved.get(id) : undefined;
    if (rc) sum += rc.overall * positionFit(rc.player.position, formation.slots[i]!.role);
  });
  return Math.round(sum / 11);
}

/** Validação completa da escalação (mesmas regras no servidor). */
export function validateLineup(lineup: Lineup, cards: OwnedCard[]): void {
  const formation = FORMATIONS.find((f) => f.id === lineup.formationId);
  if (!formation) throw new GameError('FORMACAO_INVALIDA');
  if (lineup.starters.length !== 11) throw new GameError('ESCALACAO_INVALIDA', 'A escalação precisa de 11 posições.');
  const owned = new Set(cards.map((c) => c.id));
  const used = new Set<string>();
  for (const id of [...lineup.starters, ...lineup.bench]) {
    if (id === null) continue;
    if (!owned.has(id)) throw new GameError('CARTA_INEXISTENTE');
    if (used.has(id)) throw new GameError('ESCALACAO_INVALIDA', 'Um jogador não pode estar em duas posições.');
    used.add(id);
  }
  if (lineup.bench.length > ECONOMY.maxBench) throw new GameError('ESCALACAO_INVALIDA', `No máximo ${ECONOMY.maxBench} reservas.`);
  const starters = new Set(lineup.starters.filter((x): x is string => x !== null));
  for (const role of [lineup.captainId, lineup.penaltyTakerId, lineup.freeKickTakerId, lineup.cornerTakerId]) {
    if (role !== null && !starters.has(role)) throw new GameError('ESCALACAO_INVALIDA', 'Capitão e cobradores precisam ser titulares.');
  }
}

export function isLineupComplete(lineup: Lineup): boolean {
  return lineup.starters.every((s) => s !== null);
}

/**
 * Escalação automática: melhor jogador disponível para cada slot (adaptação × overall),
 * reservas = melhores restantes, capitão = maior overall, cobradores por atributo.
 */
export function autoLineup(formationId: string, cards: OwnedCard[], catalog: Catalog): Lineup {
  const formation = getFormation(formationId);
  const resolved = [...resolveCards(cards, catalog).values()];
  const used = new Set<string>();
  // goleiro primeiro, depois defesa, meio, ataque
  const order = formation.slots.map((s, i) => ({ s, i })).sort((a, b) => groupOrder(a.s.role) - groupOrder(b.s.role));
  const starters: (string | null)[] = Array(11).fill(null);
  for (const { s, i } of order) {
    let best: ResolvedCard | undefined;
    let bestScore = -1;
    for (const rc of resolved) {
      if (used.has(rc.card.id)) continue;
      const score = rc.overall * positionFit(rc.player.position, s.role);
      if (score > bestScore) {
        bestScore = score;
        best = rc;
      }
    }
    if (best) {
      starters[i] = best.card.id;
      used.add(best.card.id);
    }
  }
  const rest = resolved.filter((rc) => !used.has(rc.card.id)).sort((a, b) => b.overall - a.overall);
  // garante um goleiro reserva, se houver
  const benchGk = rest.find((rc) => rc.player.position === 'GOL');
  const bench = [...(benchGk ? [benchGk] : []), ...rest.filter((rc) => rc !== benchGk)].slice(0, ECONOMY.maxBench).map((rc) => rc.card.id);
  const startersRc = starters.map((id) => resolved.find((rc) => rc.card.id === id)).filter((x): x is ResolvedCard => !!x);
  const bestBy = (fn: (rc: ResolvedCard) => number) => [...startersRc].sort((a, b) => fn(b) - fn(a))[0]?.card.id ?? null;
  return {
    formationId,
    starters,
    bench,
    captainId: bestBy((rc) => rc.overall),
    penaltyTakerId: bestBy((rc) => rc.player.attributes.finalizacao),
    freeKickTakerId: bestBy((rc) => rc.player.attributes.passe + rc.player.attributes.finalizacao),
    cornerTakerId: bestBy((rc) => rc.player.attributes.passe),
  };
}

function groupOrder(role: Position): number {
  return { GK: 0, DEF: 1, MID: 2, ATT: 3 }[POSITION_GROUP[role]];
}

/** Remove uma carta da escalação (usado em vendas), limpando capitão/cobradores. */
export function removeFromLineup(lineup: Lineup, cardId: string): Lineup {
  const clear = (id: string | null) => (id === cardId ? null : id);
  return {
    ...lineup,
    starters: lineup.starters.map(clear),
    bench: lineup.bench.filter((id) => id !== cardId),
    captainId: clear(lineup.captainId),
    penaltyTakerId: clear(lineup.penaltyTakerId),
    freeKickTakerId: clear(lineup.freeKickTakerId),
    cornerTakerId: clear(lineup.cornerTakerId),
  };
}

/**
 * Coloca uma carta no time titular, na posição em que ela mais fortalece o time, sem mexer no resto
 * da escalação. Quem sai vai para o banco (se couber) e passa as funções (capitão, cobranças) adiante.
 * Devolve null quando ela já é titular ou não melhora o time.
 */
export function fieldCard(lineup: Lineup, resolved: Map<string, ResolvedCard>, cardId: string): { lineup: Lineup; replacedId: string | null } | null {
  const rc = resolved.get(cardId);
  if (!rc || lineup.starters.includes(cardId)) return null;
  const { slots } = getFormation(lineup.formationId);
  const value = (c: ResolvedCard | undefined, i: number) => (c ? c.overall * positionFit(c.player.position, slots[i]!.role) : 0);
  let slot = -1;
  let gain = 0;
  lineup.starters.forEach((id, i) => {
    const g = value(rc, i) - value(id ? resolved.get(id) : undefined, i);
    if (g > gain) {
      gain = g;
      slot = i;
    }
  });
  if (slot < 0) return null;
  const out = lineup.starters[slot] ?? null;
  const pass = (id: string | null) => (id !== null && id === out ? cardId : id);
  const bench = lineup.bench.filter((id) => id !== cardId);
  if (out && bench.length < ECONOMY.maxBench) bench.push(out);
  return {
    replacedId: out,
    lineup: {
      ...lineup,
      starters: lineup.starters.map((id, i) => (i === slot ? cardId : id)),
      bench,
      captainId: pass(lineup.captainId),
      penaltyTakerId: pass(lineup.penaltyTakerId),
      freeKickTakerId: pass(lineup.freeKickTakerId),
      cornerTakerId: pass(lineup.cornerTakerId),
    },
  };
}

/** Troca a formação mantendo os mesmos titulares na mesma ordem. */
export function changeFormation(lineup: Lineup, formationId: string): Lineup {
  getFormation(formationId);
  return { ...lineup, formationId };
}

/** Comparação lado a lado de dois jogadores. */
export function comparePlayers(a: CatalogPlayer, b: CatalogPlayer): { key: keyof CatalogPlayer['attributes']; a: number; b: number; diff: number }[] {
  return (Object.keys(a.attributes) as (keyof CatalogPlayer['attributes'])[]).map((key) => ({
    key,
    a: a.attributes[key],
    b: b.attributes[key],
    diff: a.attributes[key] - b.attributes[key],
  }));
}
