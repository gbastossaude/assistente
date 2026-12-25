import type { Catalog } from '@/domain/catalog/index.ts';
import type { Decision, MatchInput, MatchResult } from '@/domain/match/engine.ts';
import type { Opponent } from '@/domain/opponents.ts';
import type { ClubIdentity, GameState, Lineup, MatchMode, OpenedPack, PackType, LevelUp, Attributes, CompetitionId } from '@/domain/types.ts';
import type { Venue } from '@/domain/championship.ts';
import type { TrainingResult } from '@/domain/training.ts';
import type { BackupFile } from './backup.ts';
import type { ChampionshipUpdate, PenaltyKickResult, QuizAnswerResult } from '@/domain/game.ts';
import type { QuizLevel, QuizPrompt, QuizSubject } from '@/domain/quiz/questions.ts';

/** Jogo de campeonato: qual fase é e quem tem o mando. */
export interface MatchCompetition {
  id: CompetitionId;
  name: string;
  round: string;
  venue: Venue;
}

export interface StartedMatch {
  matchId: string;
  mode: MatchMode;
  opponent: Opponent;
  input: MatchInput;
  /** ausente em amistosos */
  competition?: MatchCompetition;
}

export interface FinishedMatch {
  state: GameState;
  result: MatchResult;
  coins: number;
  /** níveis que o clube subiu nesta partida, com a figurinha ganha em cada um */
  levelUps: LevelUp[];
  /** moedas de bilheteria (jogos em casa) */
  gate: number;
  championship?: ChampionshipUpdate;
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
  /** Campeonatos: inscreve o clube e começa o jogo da rodada (sair no meio não perde: o mesmo jogo recomeça) */
  startChampionship(id: CompetitionId): Promise<GameState>;
  startChampionshipMatch(id: CompetitionId, mode: MatchMode): Promise<StartedMatch>;
  finishMatch(matchId: string, decisions: Decision[]): Promise<FinishedMatch>;
  /** Quiz Escolar: sorteia a pergunta (sem gabarito) e depois confere a resposta */
  quizNext(subject: QuizSubject | null, level: QuizLevel): Promise<QuizAsked>;
  quizAnswer(attemptId: string, choice: number): Promise<QuizAnswered>;
  /** Pênaltis: começa a disputa e cobra/defende um pênalti por vez */
  penaltyStart(opponentId: string): Promise<GameState>;
  penaltyKick(sessionId: string, choice: number): Promise<{ state: GameState; result: PenaltyKickResult }>;
  /** Treino: `accuracy` de 0 a 100 (mira no minijogo) */
  trainCard(cardId: string, attribute: keyof Attributes, accuracy: number): Promise<{ state: GameState; result: TrainingResult }>;
  upgradeStadium(requestId: string): Promise<GameState>;
  renameStadium(name: string): Promise<GameState>;
  /** Progresso em arquivo (sem o PIN). `restoreBackup` substitui o progresso deste aparelho */
  createBackup(): Promise<BackupFile>;
  restoreBackup(text: string): Promise<GameState>;
  /** LGPD: exporta todos os dados do jogador */
  exportData(): Promise<unknown>;
  /** LGPD: apaga todos os dados do jogador */
  deleteAllData(): Promise<void>;
}
