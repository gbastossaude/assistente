import type { Catalog } from '@/domain/catalog/index.ts';
import type { Decision, MatchInput, MatchResult } from '@/domain/match/engine.ts';
import type { Opponent } from '@/domain/opponents.ts';
import type { ClubIdentity, GameState, Lineup, MatchMode, OpenedPack } from '@/domain/types.ts';
import type { QuizAnswerResult } from '@/domain/game.ts';
import type { QuizLevel, QuizPrompt, QuizSubject } from '@/domain/quiz/questions.ts';

export interface StartedMatch {
  matchId: string;
  mode: MatchMode;
  opponent: Opponent;
  input: MatchInput;
}

export interface FinishedMatch {
  state: GameState;
  result: MatchResult;
  coins: number;
  /** true quando o servidor reexecutou a partida e confirmou o resultado */
  validated: boolean;
}

export interface QuizAsked {
  state: GameState;
  attemptId: string;
  question: QuizPrompt;
}

export interface QuizAnswered {
  state: GameState;
  result: QuizAnswerResult;
}

export interface CreateClubInput {
  nickname: string;
  identity: ClubIdentity;
}

/**
 * Contrato único entre a interface e o "servidor" do jogo.
 * - LocalBackend: modo demonstração (regras executadas no aparelho, salvas no localStorage).
 * - SupabaseBackend: modo online (regras executadas no Postgres/Edge Functions).
 */
export interface GameBackend {
  readonly kind: 'local' | 'cloud';
  readonly catalog: Catalog;
  load(): Promise<GameState | null>;
  createClub(input: CreateClubInput): Promise<GameState>;
  buy(playerId: string, requestId: string): Promise<GameState>;
  sell(cardId: string, requestId: string): Promise<GameState>;
  saveLineup(lineup: Lineup): Promise<GameState>;
  openPack(packId: string): Promise<{ state: GameState; opened: OpenedPack }>;
  exchangeDuplicate(playerId: string, mode: 'moedas' | 'evoluir'): Promise<GameState>;
  claimMission(missionId: string): Promise<GameState>;
  claimAchievement(achievementId: string): Promise<GameState>;
  claimCollection(collectionId: string): Promise<GameState>;
  startMatch(opponentId: string, mode: MatchMode): Promise<StartedMatch>;
  finishMatch(matchId: string, decisions: Decision[]): Promise<FinishedMatch>;
  /** Quiz Escolar: sorteia a pergunta (sem gabarito) e depois confere a resposta */
  quizNext(subject: QuizSubject | null, level: QuizLevel): Promise<QuizAsked>;
  quizAnswer(attemptId: string, choice: number): Promise<QuizAnswered>;
  /** LGPD: exporta todos os dados do jogador */
  exportData(): Promise<unknown>;
  /** LGPD: apaga todos os dados do jogador */
  deleteAllData(): Promise<void>;
}
