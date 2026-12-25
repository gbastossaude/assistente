/**
 * Campeonatos (fictícios).
 *
 * - liga: todos contra todos em turno único; 3 pontos por vitória e 1 por empate;
 * - mata-mata: jogo único; empate vai para os pênaltis; final em campo neutro.
 * Os jogos dos outros times são sorteados pela força de cada um quando a criança termina a rodada.
 */
import type { Reward } from './progression.ts';
import { clamp, type Rng } from './rng.ts';
import type { ChampFixture, Championship, CompetitionId } from './types.ts';

/** identificador do clube da criança nas tabelas */
export const ME = 'eu';

export type Venue = 'casa' | 'fora' | 'neutro';
export const VENUE_LABEL: Record<Venue, string> = { casa: 'Em casa', fora: 'Fora de casa', neutro: 'Campo neutro' };

export interface Competition {
  id: CompetitionId;
  name: string;
  icon: string;
  description: string;
  format: 'liga' | 'mata-mata';
  opponentIds: string[];
  /** prêmios por colocação final (3 = semifinalista no mata-mata) */
  prizes: Partial<Record<1 | 2 | 3, Reward>>;
}

export const COMPETITIONS: Competition[] = [
  {
    id: 'bairro',
    name: 'Copa do Bairro',
    icon: '🥉',
    description: 'O primeiro desafio: 3 jogos até a taça.',
    format: 'mata-mata',
    opponentIds: ['vila-feliz', 'amigos-bola', 'pe-de-moleque', 'bairro-alto', 'estrela-norte', 'pantanal', 'mare-alta'],
    prizes: { 1: { coins: 3_000, pack: 'bronze' }, 2: { coins: 1_500 }, 3: { coins: 500 } },
  },
  {
    id: 'liga',
    name: 'Liga Nacional',
    icon: '🏆',
    description: '8 times, 7 rodadas. Quem somar mais pontos é campeão.',
    format: 'liga',
    opponentIds: ['tubaroes', 'aguia-dourada', 'serra-azul', 'uniao-cerrado', 'ventania', 'estrela-norte', 'mare-alta'],
    prizes: { 1: { coins: 10_000, pack: 'prata' }, 2: { coins: 5_000, pack: 'bronze' }, 3: { coins: 2_500 } },
  },
  {
    id: 'americas',
    name: 'Taça das Américas',
    icon: '🌎',
    description: 'Mata-mata contra os vizinhos do continente.',
    format: 'mata-mata',
    opponentIds: ['condor-plata', 'pampa-unido', 'cordillera', 'celeste-rio', 'altiplano', 'guarani-sol', 'azteca-sol'],
    prizes: { 1: { coins: 12_000, pack: 'ouro' }, 2: { coins: 6_000, pack: 'prata' }, 3: { coins: 2_500 } },
  },
  {
    id: 'estrelas',
    name: 'Copa das Estrelas',
    icon: '🌟',
    description: 'Os times mais fortes da Europa do jogo.',
    format: 'mata-mata',
    opponentIds: ['real-montanha', 'lumiere', 'nordwind', 'thames-rovers', 'vesuvio', 'porto-farol', 'polder'],
    prizes: { 1: { coins: 20_000, pack: 'ouro' }, 2: { coins: 10_000, pack: 'prata' }, 3: { coins: 4_000 } },
  },
  {
    id: 'mundial',
    name: 'Mundial dos Craques',
    icon: '🌍',
    description: '16 clubes do mundo todo. 4 vitórias para ser campeão mundial!',
    format: 'mata-mata',
    opponentIds: ['tubaroes', 'aguia-dourada', 'serra-azul', 'condor-plata', 'pampa-unido', 'celeste-rio', 'real-montanha', 'lumiere', 'nordwind', 'thames-rovers', 'vesuvio', 'pacific', 'sakura', 'savana', 'azteca-sol'],
    prizes: { 1: { coins: 40_000, pack: 'lendario' }, 2: { coins: 20_000, pack: 'ouro' }, 3: { coins: 8_000, pack: 'prata' } },
  },
];

export function getCompetition(id: string): Competition | undefined {
  return COMPETITIONS.find((c) => c.id === id);
}

export function totalRounds(c: Competition): number {
  const teams = c.opponentIds.length + 1;
  return c.format === 'liga' ? teams - 1 : Math.log2(teams);
}

export function roundName(c: Competition, round: number): string {
  if (c.format === 'liga') return `${round}ª rodada`;
  return ['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final'][totalRounds(c) - round] ?? `Fase ${round}`;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const fixture = (round: number, home: string, away: string): ChampFixture => ({ round, home, away, hg: null, ag: null });

function pairUp(round: number, teams: string[]): ChampFixture[] {
  const out: ChampFixture[] = [];
  for (let i = 0; i < teams.length; i += 2) out.push(fixture(round, teams[i]!, teams[i + 1]!));
  return out;
}

/** Turno único pelo método do círculo, alternando o mando. */
function leagueFixtures(teams: string[]): ChampFixture[] {
  const n = teams.length;
  const ring = [...teams];
  const out: ChampFixture[] = [];
  for (let r = 1; r < n; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = ring[i]!;
      const b = ring[n - 1 - i]!;
      const flip = i === 0 ? r % 2 === 0 : i % 2 === 1;
      out.push(flip ? fixture(r, b, a) : fixture(r, a, b));
    }
    ring.splice(1, 0, ring.pop()!);
  }
  return out;
}

export function createChampionship(c: Competition, edition: number, startedAt: string, rng: Rng): Championship {
  const teams = shuffle([ME, ...c.opponentIds], rng);
  return {
    id: c.id,
    edition,
    startedAt,
    round: 1,
    fixtures: c.format === 'liga' ? leagueFixtures(teams) : pairUp(1, teams),
    finished: false,
    position: null,
    champion: null,
  };
}

/** Jogo da criança na rodada atual (null quando o campeonato acabou). */
export function myFixture(ch: Championship): ChampFixture | null {
  if (ch.finished) return null;
  return ch.fixtures.find((f) => f.round === ch.round && (f.home === ME || f.away === ME)) ?? null;
}

export function fixtureVenue(c: Competition, f: ChampFixture): Venue {
  if (c.format === 'mata-mata' && f.round === totalRounds(c)) return 'neutro';
  return f.home === ME ? 'casa' : 'fora';
}

/** Empate no mata-mata esperando a disputa de pênaltis. */
export function awaitingPenalties(c: Competition, ch: Championship): boolean {
  const f = myFixture(ch);
  return !!f && c.format === 'mata-mata' && f.hg !== null && f.hg === f.ag && !f.pens;
}

export function winnerOf(f: ChampFixture): string | null {
  if (f.hg === null || f.ag === null) return null;
  if (f.hg !== f.ag) return f.hg > f.ag ? f.home : f.away;
  if (f.pens) return f.pens[0] > f.pens[1] ? f.home : f.away;
  return null;
}

export interface TableRow {
  team: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  points: number;
}

/** Classificação: pontos, vitórias, saldo, gols feitos e, por fim, ordem do nome (sempre igual). */
export function leagueTable(ch: Championship): TableRow[] {
  const rows = new Map<string, TableRow>();
  const row = (team: string) => {
    let r = rows.get(team);
    if (!r) rows.set(team, (r = { team, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 }));
    return r;
  };
  for (const f of ch.fixtures) {
    const h = row(f.home);
    const a = row(f.away);
    if (f.hg === null || f.ag === null) continue;
    for (const [r, gf, ga] of [
      [h, f.hg, f.ag],
      [a, f.ag, f.hg],
    ] as const) {
      r.played++;
      r.gf += gf;
      r.ga += ga;
      if (gf > ga) r.wins++;
      else if (gf === ga) r.draws++;
      else r.losses++;
      r.points += gf > ga ? 3 : gf === ga ? 1 : 0;
    }
  }
  return [...rows.values()].sort((x, y) => y.points - x.points || y.wins - x.wins || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.team.localeCompare(y.team));
}

function goals(rng: Rng, mine: number, other: number): number {
  const lambda = clamp(1.35 * Math.exp((mine - other) * 0.045), 0.25, 4);
  let p = rng.next();
  let k = 0;
  const limit = Math.exp(-lambda);
  while (p > limit && k < 8) {
    k++;
    p *= rng.next();
  }
  return k;
}

function simulate(c: Competition, f: ChampFixture, strength: (team: string) => number, rng: Rng): ChampFixture {
  const hg = goals(rng, strength(f.home), strength(f.away));
  const ag = goals(rng, strength(f.away), strength(f.home));
  if (c.format === 'liga' || hg !== ag) return { ...f, hg, ag };
  const loser = rng.int(2, 4);
  return { ...f, hg, ag, pens: rng.next() < 0.5 ? [loser + 1, loser] : [loser, loser + 1] };
}

/** Joga os outros jogos da rodada e avança. Se a criança foi eliminada, sorteia o resto até o campeão. */
function completeRound(c: Competition, ch: Championship, strength: (team: string) => number, rng: Rng): Championship {
  let cur = ch;
  let myRound = ch.round;
  for (;;) {
    const round = cur.round;
    const fixtures = cur.fixtures.map((f) => (f.round === round && f.hg === null ? simulate(c, f, strength, rng) : f));
    cur = { ...cur, fixtures };
    const last = round === totalRounds(c);
    if (c.format === 'liga') {
      if (!last) return { ...cur, round: round + 1 };
      const table = leagueTable(cur);
      return { ...cur, finished: true, champion: table[0]!.team, position: table.findIndex((r) => r.team === ME) + 1 };
    }
    const winners = fixtures.filter((f) => f.round === round).map((f) => winnerOf(f)!);
    const alive = winners.includes(ME);
    if (alive) myRound = round + 1;
    if (last) {
      // eliminado na final = 2º; na semifinal = 3º; antes = 5º, 9º...
      const position = alive ? 1 : 2 ** (totalRounds(c) - myRound) + 1;
      return { ...cur, finished: true, champion: winners[0]!, position };
    }
    cur = { ...cur, round: round + 1, fixtures: [...fixtures, ...pairUp(round + 1, winners)] };
    if (alive) return cur;
  }
}

/** Registra o placar da criança (do ponto de vista dela). Empate no mata-mata fica esperando os pênaltis. */
export function recordMyScore(c: Competition, ch: Championship, gf: number, ga: number, strength: (team: string) => number, rng: Rng): Championship {
  const mine = myFixture(ch);
  if (!mine || mine.hg !== null) throw new Error('sem jogo para registrar');
  const played = mine.home === ME ? { ...mine, hg: gf, ag: ga } : { ...mine, hg: ga, ag: gf };
  const next = { ...ch, fixtures: ch.fixtures.map((f) => (f === mine ? played : f)) };
  return awaitingPenalties(c, next) ? next : completeRound(c, next, strength, rng);
}

/** Registra os pênaltis da criança (não pode ser empate). */
export function recordMyPenalties(c: Competition, ch: Championship, mineGoals: number, theirs: number, strength: (team: string) => number, rng: Rng): Championship {
  const f = myFixture(ch);
  if (!f || !awaitingPenalties(c, ch) || mineGoals === theirs) throw new Error('sem pênaltis para registrar');
  const pens: [number, number] = f.home === ME ? [mineGoals, theirs] : [theirs, mineGoals];
  return completeRound(c, { ...ch, fixtures: ch.fixtures.map((x) => (x === f ? { ...f, pens } : x)) }, strength, rng);
}

export function prizeFor(c: Competition, position: number | null): Reward | null {
  return position === 1 || position === 2 || position === 3 ? (c.prizes[position] ?? null) : null;
}

export function positionLabel(c: Competition, position: number): string {
  if (position === 1) return 'Campeão';
  if (c.format === 'liga') return `${position}º lugar`;
  if (position === 2) return 'Vice-campeão';
  return `Eliminado: ${roundName(c, totalRounds(c) - Math.log2(position - 1))}`;
}
