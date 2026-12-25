/**
 * Regras do Quiz Escolar.
 *
 * Cada acerto vale um jogador. Quanto mais difícil a pergunta, mais rara a carta:
 *   Fácil → Comum · Médio → Raro · Difícil → Épico · Desafio → Lendário
 *
 * Limites diários (para o quiz continuar educativo e não virar "fábrica de cartas"):
 * - tentativas e prêmios por nível e por dia (tabela QUIZ_RULES);
 * - um nível abre depois de 2 acertos no nível anterior no mesmo dia;
 * - pedir outra pergunta sem responder conta como tentativa (não dá para "pular" a difícil);
 * - depois do limite de prêmios dá para continuar treinando, sem ganhar cartas.
 */
import type { Catalog } from '../catalog/index.ts';
import type { Rng } from '../rng.ts';
import type { CatalogPlayer, GameState, QuizLevelDay, QuizState, Rarity } from '../types.ts';
import { missionDay } from '../progression.ts';
import type { QuizLevel, QuizQuestion, QuizSubject } from './questions.ts';

export interface QuizLevelRule {
  rarity: Rarity;
  /** cartas ganhas por dia (as perguntas são ilimitadas e todos os níveis ficam sempre abertos) */
  prizes: number;
}

export const QUIZ_LEVELS: QuizLevel[] = ['facil', 'medio', 'dificil', 'desafio'];
export const QUIZ_SUBJECTS: QuizSubject[] = ['portugues', 'matematica', 'ciencias'];
export const QUIZ_RECENT_LIMIT = 150;

export const QUIZ_RULES: Record<QuizLevel, QuizLevelRule> = {
  facil: { rarity: 'comum', prizes: 4 },
  medio: { rarity: 'raro', prizes: 3 },
  dificil: { rarity: 'epico', prizes: 2 },
  desafio: { rarity: 'lendario', prizes: 1 },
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
  prizesLeft: number;
}

export function quizLevelStatus(q: QuizState): QuizLevelStatus[] {
  return QUIZ_LEVELS.map((level) => {
    const rule = QUIZ_RULES[level];
    const today = q.levels[level];
    return {
      level,
      rule,
      today,
      prizesLeft: Math.max(0, rule.prizes - today.prizes),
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
  const rarity = QUIZ_RULES[level].rarity;
  const pool = catalog.collectible.filter((p) => p.rarity === rarity);
  if (pool.length === 0) throw new Error(`catálogo sem jogadores ${rarity}`);
  const missing = pool.filter((p) => !album[p.id]);
  return rng.pick(missing.length ? missing : pool);
}
