/**
 * Progresso salvo em arquivo: para guardar no celular ou levar o clube para outro aparelho.
 * O arquivo tem só o jogo (apelido, clube, cartas, moedas...). O PIN do responsável NUNCA vai junto.
 */
import { GameError } from '@/domain/errors.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import { hashHex } from '@/domain/rng.ts';
import { FORMATIONS } from '@/domain/squad.ts';
import type { GameState } from '@/domain/types.ts';

export const BACKUP_APP = 'craques-fc';
export const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: 1;
  savedAt: string;
  /** detecta arquivo cortado ou editado */
  checksum: string;
  state: GameState;
}

export function createBackup(state: GameState, now: Date): BackupFile {
  return { app: BACKUP_APP, version: 1, savedAt: now.toISOString(), checksum: hashHex(JSON.stringify(state)), state };
}

export function backupFileName(state: GameState, now: Date): string {
  const slug = state.club.name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'clube';
  return `craques-fc-${slug}-${now.toISOString().slice(0, 10)}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => Number.isInteger(v);

function looksLikeState(v: unknown): v is GameState {
  if (!isObj(v) || v.schemaVersion !== 1) return false;
  const { profile, club, stadium, cards, lineup, wallet, album, stats } = v;
  if (!isObj(profile) || typeof profile.nickname !== 'string') return false;
  if (!isObj(club) || typeof club.name !== 'string' || typeof club.shortName !== 'string' || !isInt(club.level) || !isInt(club.xp)) return false;
  if (typeof club.primary !== 'string' || typeof club.secondary !== 'string') return false;
  if (!isObj(stadium) || typeof stadium.name !== 'string' || !isInt(stadium.level) || !isInt(stadium.capacity)) return false;
  if (!Array.isArray(cards) || !cards.every((c) => isObj(c) && typeof c.id === 'string' && typeof c.playerId === 'string' && isInt(c.level) && typeof c.xp === 'number')) return false;
  if (!isObj(lineup) || !FORMATIONS.some((f) => f.id === lineup.formationId) || !Array.isArray(lineup.starters) || lineup.starters.length !== 11 || !Array.isArray(lineup.bench)) return false;
  if (!isObj(wallet) || !isInt(wallet.balance) || wallet.balance < 0 || !Array.isArray(wallet.ledger) || !wallet.ledger.every(isObj)) return false;
  if (!isObj(album) || !isObj(stats) || !isObj(v.achievements) || typeof v.missionsDay !== 'string') return false;
  return [v.packs, v.packHistory, v.missions, v.collectionsClaimed, v.matches, v.history, v.processedRequests].every(Array.isArray);
}

export interface ParsedBackup {
  state: GameState;
  savedAt: string | null;
}

/** Lê e confere o arquivo. Lança ARQUIVO_INVALIDO se não for um progresso íntegro do jogo. */
export function parseBackup(text: string): ParsedBackup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new GameError('ARQUIVO_INVALIDO');
  }
  if (!isObj(data)) throw new GameError('ARQUIVO_INVALIDO');
  const isBackup = data.app === BACKUP_APP;
  // aceita também o arquivo antigo de "Baixar meus dados" ({ estado })
  const state = isBackup ? data.state : data.estado;
  const savedAt = isBackup ? data.savedAt : data.exportadoEm;
  if (isBackup && data.version !== 1) throw new GameError('ARQUIVO_INVALIDO', 'Este arquivo é de uma versão mais nova do jogo. Atualize o app.');
  if (!looksLikeState(state)) throw new GameError('ARQUIVO_INVALIDO');
  if (isBackup && data.checksum !== hashHex(JSON.stringify(state))) throw new GameError('ARQUIVO_INVALIDO', 'O arquivo está incompleto ou foi alterado.');
  if (!verifyLedger(state.wallet).ok) throw new GameError('ARQUIVO_INVALIDO', 'Os registros de moedas deste arquivo foram alterados.');
  return { state, savedAt: typeof savedAt === 'string' && !Number.isNaN(Date.parse(savedAt)) ? savedAt : null };
}
