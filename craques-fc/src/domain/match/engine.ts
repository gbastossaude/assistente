/**
 * MOTOR DE PARTIDAS DO CRAQUES FC
 *
 * Determinístico: (seed, snapshots dos times, lista de decisões) → resultado SEMPRE igual.
 * É isso que permite ao servidor revalidar a partida: a Edge Function `finish-match`
 * reexecuta este mesmo código com o seed gerado no servidor e as decisões enviadas.
 *
 * Considera: atributos, overall, adaptação à posição, formação, química, estratégia,
 * fadiga (stamina cai minuto a minuto), capitão, cobradores e aleatoriedade controlada.
 */
import { createRng, clamp, type Rng } from '../rng.ts';
import { positionFit, POSITION_GROUP } from '../positions.ts';
import { getFormation } from '../squad.ts';
import { GameError } from '../errors.ts';
import type { Attributes, Position, PositionGroup, Strategy } from '../types.ts';

export interface SnapPlayer {
  cardId: string;
  name: string;
  position: Position;
  overall: number;
  attributes: Attributes;
}

export interface TeamSnapshot {
  name: string;
  formationId: string;
  strategy: Strategy;
  /** 0–100 */
  chemistry: number;
  /** força da torcida: multiplica a força do time (ausente = 1) */
  boost?: number;
  starters: SnapPlayer[];
  bench: SnapPlayer[];
  captainId?: string | null;
  penaltyTakerId?: string | null;
  freeKickTakerId?: string | null;
  cornerTakerId?: string | null;
}

export interface MatchInput {
  seed: number;
  home: TeamSnapshot;
  away: TeamSnapshot;
}

export type Decision =
  | { minute: number; type: 'strategy'; strategy: Strategy }
  | { minute: number; type: 'formation'; formationId: string }
  | { minute: number; type: 'sub'; outCardId: string; inCardId: string };

export type Side = 'home' | 'away';

export type MatchEventType = 'inicio' | 'gol' | 'chance' | 'defesa' | 'fora' | 'penalti' | 'falta' | 'escanteio' | 'intervalo' | 'fim' | 'sub' | 'estrategia' | 'formacao';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  side: Side | null;
  playerId?: string;
  assistId?: string;
  text: string;
  score?: [number, number];
}

export interface SideStats {
  possession: number; // %
  shots: number;
  onTarget: number;
  passes: number;
  tackles: number;
  saves: number;
}

export interface PlayerLine {
  cardId: string;
  name: string;
  side: Side;
  goals: number;
  assists: number;
  rating: number;
  minutes: number;
}

export interface MatchResult {
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  stats: { home: SideStats; away: SideStats };
  players: PlayerLine[];
  mvp: PlayerLine;
}

interface LivePlayer extends SnapPlayer {
  stamina: number;
  slot: number;
  enteredAt: number;
  leftAt: number | null;
}

interface LiveSide {
  name: string;
  formationId: string;
  strategy: Strategy;
  chemistry: number;
  boost: number;
  onField: LivePlayer[];
  bench: SnapPlayer[];
  used: LivePlayer[]; // quem já saiu
  subsUsed: number;
  goals: number;
  possessionMinutes: number;
  stats: Omit<SideStats, 'possession'>;
  lines: Map<string, { goals: number; assists: number; onTarget: number; saves: number; conceded: number }>;
  captainId: string | null;
  penaltyTakerId: string | null;
  freeKickTakerId: string | null;
  cornerTakerId: string | null;
}

export interface LiveMatch {
  input: MatchInput;
  /** minutos já jogados (0–90) */
  minute: number;
  rngState: number;
  home: LiveSide;
  away: LiveSide;
  events: MatchEvent[];
  decisions: Decision[];
  finished: boolean;
}

export const MAX_SUBS = 5;
export const STRATEGIES: Strategy[] = ['equilibrado', 'ataque', 'defesa', 'pressao'];

export const STRATEGY_LABEL: Record<Strategy, string> = {
  equilibrado: 'Equilibrado',
  ataque: 'Atacar',
  defesa: 'Defender',
  pressao: 'Pressionar',
};

const STRATEGY_MOD: Record<Strategy, { att: number; def: number; mid: number; drain: number }> = {
  equilibrado: { att: 1, def: 1, mid: 1, drain: 1 },
  ataque: { att: 1.12, def: 0.9, mid: 1, drain: 1.1 },
  defesa: { att: 0.85, def: 1.15, mid: 0.97, drain: 0.95 },
  pressao: { att: 1.04, def: 1.02, mid: 1.1, drain: 1.35 },
};

function initSide(t: TeamSnapshot): LiveSide {
  if (t.starters.length !== 11) throw new GameError('PARTIDA_INVALIDA', 'Cada time precisa de 11 titulares.');
  getFormation(t.formationId);
  const lines = new Map<string, { goals: number; assists: number; onTarget: number; saves: number; conceded: number }>();
  const onField = t.starters.map((p, slot) => {
    lines.set(p.cardId, { goals: 0, assists: 0, onTarget: 0, saves: 0, conceded: 0 });
    return { ...p, stamina: 100, slot, enteredAt: 0, leftAt: null };
  });
  return {
    name: t.name,
    formationId: t.formationId,
    strategy: t.strategy,
    chemistry: clamp(t.chemistry, 0, 100),
    boost: clamp(t.boost ?? 1, 1, 1.05),
    onField,
    bench: [...t.bench],
    used: [],
    subsUsed: 0,
    goals: 0,
    possessionMinutes: 0,
    stats: { shots: 0, onTarget: 0, passes: 0, tackles: 0, saves: 0 },
    lines,
    captainId: t.captainId ?? null,
    penaltyTakerId: t.penaltyTakerId ?? null,
    freeKickTakerId: t.freeKickTakerId ?? null,
    cornerTakerId: t.cornerTakerId ?? null,
  };
}

export function createMatch(input: MatchInput): LiveMatch {
  const home = initSide(input.home);
  const away = initSide(input.away);
  return {
    input,
    minute: 0,
    rngState: input.seed >>> 0,
    home,
    away,
    events: [{ minute: 0, type: 'inicio', side: null, text: `Começa o jogo! ${home.name} x ${away.name}`, score: [0, 0] }],
    decisions: [],
    finished: false,
  };
}

function roleOf(side: LiveSide, p: LivePlayer): Position {
  return getFormation(side.formationId).slots[p.slot]!.role;
}

function groupOf(side: LiveSide, p: LivePlayer): PositionGroup {
  return POSITION_GROUP[roleOf(side, p)];
}

function eff(side: LiveSide, p: LivePlayer, value: number): number {
  const fit = positionFit(p.position, roleOf(side, p));
  return value * fit * (0.7 + 0.3 * (p.stamina / 100));
}

interface Strength {
  attack: number;
  midfield: number;
  defense: number;
  keeper: number;
}

function strength(side: LiveSide): Strength {
  const style = getFormation(side.formationId).style;
  const mod = STRATEGY_MOD[side.strategy];
  const chem = 0.9 + 0.2 * (side.chemistry / 100);
  const captain = side.onField.some((p) => p.cardId === side.captainId) ? 1.02 : 1;
  const acc = { att: [0, 0], mid: [0, 0], def: [0, 0] };
  let keeper = 40;
  for (const p of side.onField) {
    const a = p.attributes;
    const g = groupOf(side, p);
    if (g === 'GK') {
      keeper = eff(side, p, a.defesa * 0.7 + a.fisico * 0.3);
      continue;
    }
    const attV = eff(side, p, a.finalizacao * 0.4 + a.drible * 0.3 + a.velocidade * 0.3);
    const midV = eff(side, p, a.passe * 0.5 + a.drible * 0.2 + a.fisico * 0.3);
    const defV = eff(side, p, a.defesa * 0.6 + a.fisico * 0.25 + a.velocidade * 0.15);
    const w = { DEF: [0.15, 0.3, 1], MID: [0.5, 1, 0.4], ATT: [1, 0.35, 0.1] }[g];
    acc.att[0] += attV * w[0]!;
    acc.att[1] += w[0]!;
    acc.mid[0] += midV * w[1]!;
    acc.mid[1] += w[1]!;
    acc.def[0] += defV * w[2]!;
    acc.def[1] += w[2]!;
  }
  const avg = (x: number[]) => (x[1]! > 0 ? x[0]! / x[1]! : 30);
  const k = chem * captain * side.boost;
  return {
    attack: avg(acc.att) * style.attack * mod.att * k,
    midfield: avg(acc.mid) * style.midfield * mod.mid * k,
    defense: avg(acc.def) * style.defense * mod.def * k,
    keeper: keeper * k,
  };
}

function line(side: LiveSide, cardId: string) {
  let l = side.lines.get(cardId);
  if (!l) {
    l = { goals: 0, assists: 0, onTarget: 0, saves: 0, conceded: 0 };
    side.lines.set(cardId, l);
  }
  return l;
}

const SHOOT_WEIGHT: Record<PositionGroup, number> = { GK: 0, DEF: 0.3, MID: 1.5, ATT: 3 };

function pickShooter(rng: Rng, side: LiveSide): LivePlayer {
  return rng.weighted(side.onField, (p) => SHOOT_WEIGHT[groupOf(side, p)] * p.attributes.finalizacao);
}

function pickAssist(rng: Rng, side: LiveSide, shooter: LivePlayer): LivePlayer | undefined {
  const mates = side.onField.filter((p) => p !== shooter && groupOf(side, p) !== 'GK');
  if (!mates.length || rng.next() > 0.75) return undefined;
  return rng.weighted(mates, (p) => p.attributes.passe * (groupOf(side, p) === 'DEF' ? 0.4 : 1));
}

function keeperOf(side: LiveSide): LivePlayer | undefined {
  return side.onField.find((p) => groupOf(side, p) === 'GK');
}

function takerOrBest(side: LiveSide, id: string | null, attr: keyof Attributes): LivePlayer {
  return side.onField.find((p) => p.cardId === id) ?? [...side.onField].sort((a, b) => b.attributes[attr] - a.attributes[attr])[0]!;
}

function score(m: LiveMatch): [number, number] {
  return [m.home.goals, m.away.goals];
}

function registerGoal(m: LiveMatch, side: Side, scorer: LivePlayer, assist: LivePlayer | undefined, how: string) {
  const s = m[side];
  const other = m[side === 'home' ? 'away' : 'home'];
  s.goals += 1;
  line(s, scorer.cardId).goals += 1;
  if (assist) line(s, assist.cardId).assists += 1;
  const gk = keeperOf(other);
  if (gk) line(other, gk.cardId).conceded += 1;
  m.events.push({
    minute: m.minute,
    type: 'gol',
    side,
    playerId: scorer.cardId,
    assistId: assist?.cardId,
    text: `GOOOL do ${s.name}! ${scorer.name}${how}${assist ? ` (assistência de ${assist.name})` : ''}`,
    score: score(m),
  });
}

function shotOutcome(rng: Rng, m: LiveMatch, side: Side, shooter: LivePlayer, finishing: number, keeper: number, bonus: number) {
  const s = m[side];
  const other = m[side === 'home' ? 'away' : 'home'];
  s.stats.shots += 1;
  const onTargetP = clamp(0.35 + (finishing - 60) / 150 + bonus * 0.3, 0.2, 0.75);
  if (rng.next() >= onTargetP) {
    m.events.push({ minute: m.minute, type: 'fora', side, playerId: shooter.cardId, text: `${shooter.name} chuta… pra fora!` });
    return false;
  }
  s.stats.onTarget += 1;
  line(s, shooter.cardId).onTarget += 1;
  const goalP = clamp(0.35 * Math.pow(finishing / Math.max(30, keeper), 1.2) + bonus, 0.12, 0.85);
  if (rng.next() < goalP) return true;
  other.stats.saves += 1;
  const gk = keeperOf(other);
  if (gk) line(other, gk.cardId).saves += 1;
  m.events.push({ minute: m.minute, type: 'defesa', side: side === 'home' ? 'away' : 'home', playerId: gk?.cardId, text: `Que defesa de ${gk?.name ?? 'goleiro'}! Chute de ${shooter.name}.` });
  return false;
}

function simulateMinute(m: LiveMatch, rng: Rng) {
  m.minute += 1;
  const hs = strength(m.home);
  const as = strength(m.away);
  const k = 2;
  const pHome = Math.pow(hs.midfield, k) / (Math.pow(hs.midfield, k) + Math.pow(as.midfield, k));
  const side: Side = rng.next() < pHome ? 'home' : 'away';
  const att = m[side];
  const def = m[side === 'home' ? 'away' : 'home'];
  const aS = side === 'home' ? hs : as;
  const dS = side === 'home' ? as : hs;
  att.possessionMinutes += 1;
  att.stats.passes += rng.int(4, 9);
  const chance = clamp(0.22 * Math.pow(aS.attack / Math.max(20, dS.defense), 1.5), 0.05, 0.4);
  if (rng.next() < chance) {
    const roll = rng.next();
    if (roll < 0.03) {
      const taker = takerOrBest(att, att.penaltyTakerId, 'finalizacao');
      m.events.push({ minute: m.minute, type: 'penalti', side, playerId: taker.cardId, text: `Pênalti para o ${att.name}! ${taker.name} vai cobrar…` });
      if (shotOutcome(rng, m, side, taker, eff(att, taker, taker.attributes.finalizacao), dS.keeper, 0.4)) registerGoal(m, side, taker, undefined, ' converte o pênalti');
    } else if (roll < 0.08) {
      const taker = takerOrBest(att, att.freeKickTakerId, 'passe');
      m.events.push({ minute: m.minute, type: 'falta', side, playerId: taker.cardId, text: `Falta perigosa! ${taker.name} na bola…` });
      const fk = eff(att, taker, taker.attributes.passe * 0.5 + taker.attributes.finalizacao * 0.5);
      if (shotOutcome(rng, m, side, taker, fk, dS.keeper, -0.05)) registerGoal(m, side, taker, undefined, ' de falta, que golaço');
    } else {
      const shooter = pickShooter(rng, att);
      const finishing = eff(att, shooter, shooter.attributes.finalizacao * 0.7 + shooter.attributes.drible * 0.3);
      if (shotOutcome(rng, m, side, shooter, finishing, dS.keeper, 0)) registerGoal(m, side, shooter, pickAssist(rng, att, shooter), '');
      else if (rng.next() < 0.3) {
        const taker = takerOrBest(att, att.cornerTakerId, 'passe');
        const headers = att.onField.filter((p) => p !== taker && groupOf(att, p) !== 'GK');
        m.events.push({ minute: m.minute, type: 'escanteio', side, playerId: taker.cardId, text: `Escanteio para o ${att.name}. ${taker.name} cobra.` });
        if (headers.length && rng.next() < 0.1 * (taker.attributes.passe / 70)) {
          const header = rng.weighted(headers, (p) => p.attributes.fisico);
          att.stats.shots += 1;
          att.stats.onTarget += 1;
          registerGoal(m, side, header, taker, ' de cabeça');
        }
      }
    }
  } else if (rng.next() < 0.35) {
    def.stats.tackles += 1;
  }
  // fadiga
  for (const s of [m.home, m.away]) {
    const drain = STRATEGY_MOD[s.strategy].drain;
    for (const p of s.onField) p.stamina = Math.max(0, p.stamina - (0.35 + (100 - p.attributes.fisico) / 250) * drain);
  }
  if (m.minute === 45) m.events.push({ minute: 45, type: 'intervalo', side: null, text: 'Intervalo!', score: score(m) });
}

/** Aplica uma decisão no minuto atual. Lança DECISAO_INVALIDA se não for permitida. */
export function applyDecision(m: LiveMatch, d: Decision, side: Side = 'home'): void {
  if (m.finished) throw new GameError('DECISAO_INVALIDA', 'A partida já terminou.');
  if (!Number.isInteger(d.minute) || d.minute !== m.minute || d.minute < 0 || d.minute > 89) throw new GameError('DECISAO_INVALIDA', 'Minuto inválido.');
  const s = m[side];
  if (d.type === 'strategy') {
    if (!STRATEGIES.includes(d.strategy)) throw new GameError('DECISAO_INVALIDA');
    if (s.strategy === d.strategy) return;
    s.strategy = d.strategy;
    m.events.push({ minute: m.minute, type: 'estrategia', side, text: `${s.name} muda a estratégia: ${STRATEGY_LABEL[d.strategy]}` });
  } else if (d.type === 'formation') {
    try {
      getFormation(d.formationId);
    } catch {
      throw new GameError('DECISAO_INVALIDA', 'Formação inválida.');
    }
    if (s.formationId === d.formationId) return;
    s.formationId = d.formationId;
    m.events.push({ minute: m.minute, type: 'formacao', side, text: `${s.name} muda para o ${d.formationId}` });
  } else if (d.type === 'sub') {
    if (s.subsUsed >= MAX_SUBS) throw new GameError('DECISAO_INVALIDA', `Máximo de ${MAX_SUBS} substituições.`);
    const outIdx = s.onField.findIndex((p) => p.cardId === d.outCardId);
    const inIdx = s.bench.findIndex((p) => p.cardId === d.inCardId);
    if (outIdx < 0 || inIdx < 0) throw new GameError('DECISAO_INVALIDA', 'Substituição inválida.');
    const out = s.onField[outIdx]!;
    const inc = s.bench[inIdx]!;
    out.leftAt = m.minute;
    s.used.push(out);
    s.bench.splice(inIdx, 1);
    s.onField[outIdx] = { ...inc, stamina: 100, slot: out.slot, enteredAt: m.minute, leftAt: null };
    line(s, inc.cardId);
    s.subsUsed += 1;
    if (s.captainId === out.cardId) s.captainId = null;
    m.events.push({ minute: m.minute, type: 'sub', side, playerId: inc.cardId, text: `Substituição no ${s.name}: entra ${inc.name}, sai ${out.name}` });
  } else {
    throw new GameError('DECISAO_INVALIDA');
  }
  m.decisions.push(d);
}

/** Inteligência simples (e determinística) do time visitante. */
function awayAi(m: LiveMatch) {
  const s = m.away;
  const diff = m.away.goals - m.home.goals;
  if (m.minute === 60 || m.minute === 75) {
    const target: Strategy = diff < 0 ? 'ataque' : diff > 0 && m.minute === 75 ? 'defesa' : s.strategy;
    if (target !== s.strategy) {
      s.strategy = target;
      m.events.push({ minute: m.minute, type: 'estrategia', side: 'away', text: `${s.name} muda a estratégia: ${STRATEGY_LABEL[target]}` });
    }
    if (s.subsUsed < MAX_SUBS && s.bench.length) {
      const tired = [...s.onField].filter((p) => groupOf(s, p) !== 'GK').sort((a, b) => a.stamina - b.stamina)[0];
      if (tired) {
        const g = POSITION_GROUP[tired.position];
        const inc = s.bench.find((b) => POSITION_GROUP[b.position] === g) ?? s.bench.find((b) => b.position !== 'GOL');
        if (inc) {
          const out = s.onField.indexOf(tired);
          tired.leftAt = m.minute;
          s.used.push(tired);
          s.bench.splice(s.bench.indexOf(inc), 1);
          s.onField[out] = { ...inc, stamina: 100, slot: tired.slot, enteredAt: m.minute, leftAt: null };
          line(s, inc.cardId);
          s.subsUsed += 1;
          m.events.push({ minute: m.minute, type: 'sub', side: 'away', playerId: inc.cardId, text: `Substituição no ${s.name}: entra ${inc.name}, sai ${tired.name}` });
        }
      }
    }
  }
}

/** Avança a partida até `toMinute` (inclusive), sem decisões novas. */
export function advance(m: LiveMatch, toMinute: number): LiveMatch {
  const target = Math.min(90, Math.max(m.minute, Math.floor(toMinute)));
  const rng = createRng(m.rngState);
  while (m.minute < target) {
    awayAi(m);
    simulateMinute(m, rng);
  }
  m.rngState = rng.state();
  if (m.minute >= 90 && !m.finished) {
    m.finished = true;
    m.events.push({ minute: 90, type: 'fim', side: null, text: `Fim de jogo! ${m.home.name} ${m.home.goals} x ${m.away.goals} ${m.away.name}`, score: score(m) });
  }
  return m;
}

function sideStats(s: LiveSide, total: number): SideStats {
  return { ...s.stats, possession: Math.round((s.possessionMinutes / Math.max(1, total)) * 100) };
}

/** Consolida o resultado de uma partida terminada. */
export function finalize(m: LiveMatch): MatchResult {
  if (!m.finished) throw new GameError('PARTIDA_INVALIDA', 'A partida ainda não terminou.');
  const total = m.home.possessionMinutes + m.away.possessionMinutes;
  const players: PlayerLine[] = [];
  for (const side of ['home', 'away'] as const) {
    const s = m[side];
    const won = side === 'home' ? m.home.goals > m.away.goals : m.away.goals > m.home.goals;
    const lost = side === 'home' ? m.home.goals < m.away.goals : m.away.goals < m.home.goals;
    const conceded = side === 'home' ? m.away.goals : m.home.goals;
    for (const p of [...s.used, ...s.onField]) {
      const l = line(s, p.cardId);
      const minutes = (p.leftAt ?? 90) - p.enteredAt;
      const g = POSITION_GROUP[p.position];
      let r = 6 + l.goals * 1 + l.assists * 0.6 + l.onTarget * 0.1 + l.saves * 0.3 - l.conceded * 0.3;
      if (won) r += 0.3;
      if (lost) r -= 0.2;
      if (conceded === 0 && (g === 'DEF' || g === 'GK')) r += 0.5;
      r += (p.overall - 70) / 40;
      players.push({ cardId: p.cardId, name: p.name, side, goals: l.goals, assists: l.assists, minutes, rating: Math.round(clamp(r, 3, 10) * 10) / 10 });
    }
  }
  const mvp = [...players].sort((a, b) => b.rating - a.rating || b.goals - a.goals || a.name.localeCompare(b.name))[0]!;
  return {
    homeGoals: m.home.goals,
    awayGoals: m.away.goals,
    events: m.events,
    stats: { home: sideStats(m.home, total), away: sideStats(m.away, total) },
    players,
    mvp,
  };
}

/** Valida a lista de decisões (ordem, minutos, quantidade). */
export function validateDecisions(decisions: Decision[]): void {
  if (!Array.isArray(decisions) || decisions.length > 40) throw new GameError('DECISAO_INVALIDA', 'Decisões demais.');
  let last = 0;
  for (const d of decisions) {
    if (!d || typeof d !== 'object' || !Number.isInteger(d.minute) || d.minute < last || d.minute > 89) throw new GameError('DECISAO_INVALIDA');
    last = d.minute;
  }
}

/** Simula a partida inteira aplicando as decisões no minuto em que foram tomadas. */
export function simulateMatch(input: MatchInput, decisions: Decision[] = []): MatchResult {
  validateDecisions(decisions);
  const m = createMatch(input);
  const queue = [...decisions];
  while (!m.finished) {
    while (queue.length && queue[0]!.minute === m.minute) applyDecision(m, queue.shift()!);
    advance(m, m.minute + 1);
  }
  if (queue.length) throw new GameError('DECISAO_INVALIDA');
  return finalize(m);
}

/** Copia profunda do estado ao vivo (para a UI poder guardar versões). */
export function cloneLive(m: LiveMatch): LiveMatch {
  const cloneSide = (s: LiveSide): LiveSide => ({
    ...s,
    onField: s.onField.map((p) => ({ ...p })),
    bench: [...s.bench],
    used: s.used.map((p) => ({ ...p })),
    stats: { ...s.stats },
    lines: new Map([...s.lines].map(([k, v]) => [k, { ...v }])),
  });
  return { ...m, home: cloneSide(m.home), away: cloneSide(m.away), events: [...m.events], decisions: [...m.decisions] };
}

/** Situação da partida ao vivo para a interface. */
export function liveView(m: LiveMatch) {
  const total = Math.max(1, m.home.possessionMinutes + m.away.possessionMinutes);
  return {
    minute: m.minute,
    score: score(m),
    possession: Math.round((m.home.possessionMinutes / total) * 100),
    homeStrategy: m.home.strategy,
    homeFormation: m.home.formationId,
    subsLeft: MAX_SUBS - m.home.subsUsed,
    onField: m.home.onField.map((p) => ({ cardId: p.cardId, name: p.name, position: p.position, stamina: Math.round(p.stamina), role: roleOf(m.home, p) })),
    bench: m.home.bench,
    finished: m.finished,
  };
}
