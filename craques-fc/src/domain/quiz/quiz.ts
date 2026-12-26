/**
 * Regras do Quiz Escolar.
 *
 * Cada rodada tem 5 perguntas. Quem acerta a maioria (3 ou mais) ganha um jogador.
 * Quanto mais difícil o nível, mais rara a carta:
 *   Fácil → Comum · Médio → Raro · Difícil → Épico · Desafio → Lendário
 *
 * Todos os níveis ficam sempre abertos, sem limite de rodadas.
 */
import type { Catalog } from '../catalog/index.ts';
import type { Rng } from '../rng.ts';
import type { CatalogPlayer, GameState, QuizLevelDay, QuizState, Rarity } from '../types.ts';
import { missionDay } from '../progression.ts';
import type { QuizLevel, QuizQuestion, QuizSubject } from './questions.ts';

export interface QuizLevelRule {
  /** raridade do jogador ganho em cada rodada vencida (todos os níveis sempre abertos) */
  rarity: Rarity;
}

export const QUIZ_LEVELS: QuizLevel[] = ['facil', 'medio', 'dificil', 'desafio'];
export const QUIZ_SUBJECTS: QuizSubject[] = ['portugues', 'matematica', 'ciencias'];
export const QUIZ_RECENT_LIMIT = 150;
/** Perguntas por rodada. Terminou, pode começar outra na hora. */
export const QUIZ_ROUND_SIZE = 5;
/** Acertos para ganhar a figurinha da rodada: a maioria. */
export const QUIZ_ROUND_WIN = Math.floor(QUIZ_ROUND_SIZE / 2) + 1;

export const QUIZ_RULES: Record<QuizLevel, QuizLevelRule> = {
  facil: { rarity: 'comum' },
  medio: { rarity: 'raro' },
  dificil: { rarity: 'epico' },
  desafio: { rarity: 'lendario' },
};

const zero = (): QuizLevelDay => ({ attempts: 0, correct: 0, prizes: 0 });

export function emptyQuizState(day: string): QuizState {
  return { day, levels: { facil: zero(), medio: zero(), dificil: zero(), desafio: zero() }, pending: null, recent: [], totalAnswered: 0, totalCorrect: 0 };
}

/** Garante o estado do quiz e zera os contadores quando muda o dia. */
export function quizOf(s: GameState, now: Date): QuizState {
  const day = missionDay(now);
  const q = s.quiz ?? emptyQuizState(day);
  if (q.day === day) return q;
  return { ...q, day, levels: emptyQuizState(day).levels, pending: null };
}

export interface QuizLevelStatus {
  level: QuizLevel;
  rule: QuizLevelRule;
  today: QuizLevelDay;
}

export function quizLevelStatus(q: QuizState): QuizLevelStatus[] {
  return QUIZ_LEVELS.map((level) => {
    const rule = QUIZ_RULES[level];
    const today = q.levels[level];
    return {
      level,
      rule,
      today,
    };
  });
}

export function getQuestion(id: string, bank: QuizQuestion[]): QuizQuestion | undefined {
  return bank.find((q) => q.id === id);
}

/** Sorteia uma pergunta da matéria/nível, evitando as recentes. `subject = null` mistura as matérias. */
export function pickQuestion(subject: QuizSubject | null, level: QuizLevel, recent: string[], rng: Rng, bank: QuizQuestion[]): QuizQuestion {
  const pool = bank.filter((q) => q.level === level && (subject === null || q.subject === subject));
  if (pool.length === 0) throw new Error(`sem perguntas para ${subject ?? 'todas'}/${level}`);
  const fresh = pool.filter((q) => !recent.includes(q.id));
  return rng.pick(fresh.length ? fresh : pool);
}

/** Sorteia o jogador do prêmio: raridade do nível, preferindo quem ainda não está no álbum. */
export function pickRewardPlayer(level: QuizLevel, catalog: Catalog, album: GameState['album'], rng: Rng): CatalogPlayer {
  return pickPrizePlayer(QUIZ_RULES[level].rarity, catalog, album, rng);
}

/** Sorteia uma figurinha da raridade, preferindo quem ainda não está no álbum. */
export function pickPrizePlayer(rarity: Rarity, catalog: Catalog, album: GameState['album'], rng: Rng): CatalogPlayer {
  const pool = catalog.collectible.filter((p) => p.rarity === rarity);
  if (pool.length === 0) throw new Error(`catálogo sem jogadores ${rarity}`);
  const missing = pool.filter((p) => !album[p.id]);
  return rng.pick(missing.length ? missing : pool);
}
