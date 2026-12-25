import type { Catalog } from '@/domain/catalog/index.ts';
import type { Decision, MatchInput, MatchResult } from '@/domain/match/engine.ts';
import type { Opponent } from '@/domain/opponents.ts';
import type { ClubIdentity, GameState, Lineup, MatchMode, OpenedPack, PackType, LevelUp } from '@/domain/types.ts';
import type { PenaltyKickResult, QuizAnswerResult } from '@/domain/game.ts';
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
  /** níveis que o clube subiu nesta partida, com a figurinha ganha em cada um */
  levelUps: LevelUp[];
  /** sempre false: o resultado é calculado neste aparelho (campo mantido no histórico salvo) */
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
 * Contrato único entre a interface e as regras do jogo.
 * LocalBackend: regras executadas no aparelho, salvas no localStorage.
 */
export interface GameBackend {
  readonly kind: 'local';
  readonly catalog: Catalog;
  load(): Promise<GameState | null>;
  createClub(input: CreateClubInput): Promise<GameState>;
  buy(playerId: string, requestId: string): Promise<GameState>;
  sell(cardId: string, requestId: string): Promise<GameState>;
  saveLineup(lineup: Lineup): Promise<GameState>;
  buyPack(type: PackType, requestId: string): Promise<GameState>;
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
  /** Pênaltis: começa a disputa e cobra/defende um pênalti por vez */
  penaltyStart(opponentId: string): Promise<GameState>;
  penaltyKick(sessionId: string, choice: number): Promise<{ state: GameState; result: PenaltyKickResult }>;
  /** LGPD: exporta todos os dados do jogador */
  exportData(): Promise<unknown>;
  /** LGPD: apaga todos os dados do jogador */
  deleteAllData(): Promise<void>;
}
