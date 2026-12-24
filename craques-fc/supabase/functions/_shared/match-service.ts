/**
 * Regras de servidor das partidas (usadas pelas Edge Functions start-match e finish-match).
 *
 * - O time da casa é montado A PARTIR DO BANCO (não do que o aparelho envia).
 * - O seed é sorteado no servidor e guardado com a partida.
 * - No fim, o motor é REEXECUTADO com o seed guardado + as decisões do jogador:
 *   o placar nunca vem do aparelho.
 */
import { Catalog } from './domain/catalog/index.ts';
import { GameError } from './domain/errors.ts';
import { buildHomeSnapshot } from './domain/game.ts';
import { createMatch, simulateMatch, validateDecisions, type Decision, type MatchInput, type MatchResult, type TeamSnapshot } from './domain/match/engine.ts';
import type { Opponent } from './domain/opponents.ts';
import type { CatalogPlayer, GameState, MatchMode } from './domain/types.ts';

export interface MatchRow {
  id: string;
  ownerId: string;
  status: 'em_andamento' | 'finalizada' | 'abandonada';
  input: MatchInput;
}

/** Acesso ao banco (supabase-js com service_role em produção; pg nos testes). */
export interface MatchDb {
  gameState(userId: string): Promise<GameState | null>;
  players(): Promise<CatalogPlayer[]>;
  opponentSnapshot(aiKey: string): Promise<TeamSnapshot | null>;
  matchStart(userId: string, aiKey: string, mode: MatchMode, seed: number, input: MatchInput): Promise<{ match_id: string; opponent: Opponent }>;
  match(matchId: string): Promise<MatchRow | null>;
  finishMatch(userId: string, matchId: string, result: MatchResult, decisions: Decision[]): Promise<{ state: GameState; coins: number }>;
}

let catalogCache: { at: number; catalog: Catalog } | null = null;
async function catalogOf(db: MatchDb): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < 5 * 60_000) return catalogCache.catalog;
  const players = await db.players();
  if (players.length === 0) throw new GameError('ERRO_SERVIDOR', 'catálogo vazio (rode o seed)');
  catalogCache = { at: Date.now(), catalog: new Catalog(players) };
  return catalogCache.catalog;
}

export function randomSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0]!;
}

export async function startMatch(db: MatchDb, userId: string, body: unknown, seed = randomSeed()) {
  const { opponentId, mode } = (body ?? {}) as { opponentId?: unknown; mode?: unknown };
  if (typeof opponentId !== 'string' || !/^[a-z0-9-]{2,40}$/.test(opponentId)) throw new GameError('PARTIDA_INVALIDA', 'Adversário inválido.');
  if (mode !== 'auto' && mode !== 'interativo') throw new GameError('PARTIDA_INVALIDA', 'Modo inválido.');
  const state = await db.gameState(userId);
  if (!state) throw new GameError('ERRO_SERVIDOR', 'Clube não encontrado.');
  const away = await db.opponentSnapshot(opponentId);
  if (!away) throw new GameError('PARTIDA_INVALIDA', 'Adversário não encontrado.');
  const home = buildHomeSnapshot(state, await catalogOf(db));
  const input: MatchInput = { seed, home, away };
  createMatch(input); // valida os dois times antes de gravar
  const r = await db.matchStart(userId, opponentId, mode, seed, input);
  return { matchId: r.match_id, input, opponent: r.opponent };
}

export async function finishMatch(db: MatchDb, userId: string, body: unknown) {
  const { matchId, decisions } = (body ?? {}) as { matchId?: unknown; decisions?: unknown };
  if (typeof matchId !== 'string' || !/^[0-9a-f-]{36}$/i.test(matchId)) throw new GameError('PARTIDA_INVALIDA');
  const list = (decisions ?? []) as Decision[];
  validateDecisions(list);
  const m = await db.match(matchId);
  if (!m || m.ownerId !== userId) throw new GameError('PARTIDA_INVALIDA', 'Partida não encontrada.');
  if (m.status !== 'em_andamento') throw new GameError('PARTIDA_INVALIDA', 'Esta partida não está em andamento.');
  // reexecuta a partida inteira no servidor (decisões inválidas lançam DECISAO_INVALIDA)
  const result = simulateMatch(m.input, list);
  const r = await db.finishMatch(userId, matchId, result, list);
  return { state: r.state, result, coins: r.coins };
}
