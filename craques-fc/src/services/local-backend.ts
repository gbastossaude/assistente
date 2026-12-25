/**
 * Executa as regras do jogo no aparelho e salva no localStorage.
 *
 * Limitação conhecida e documentada: sem servidor, alguém com acesso às ferramentas do
 * navegador pode alterar os dados locais. Por isso o ledger é encadeado por hash e
 * conferido a cada carregamento (alterações são detectadas e sinalizadas, não impedidas).
 */
import { demoCatalog, type Catalog } from '@/domain/catalog/index.ts';
import * as game from '@/domain/game.ts';
import { GameError } from '@/domain/errors.ts';
import { verifyLedger } from '@/domain/ledger.ts';
import { createMatch, simulateMatch, type Decision, type MatchInput } from '@/domain/match/engine.ts';
import { getOpponent, opponentSnapshot, type Opponent } from '@/domain/opponents.ts';
import { createRng } from '@/domain/rng.ts';
import type { GameState, Lineup, MatchMode, PackType } from '@/domain/types.ts';
import type { QuizLevel, QuizQuestion, QuizSubject } from '@/domain/quiz/questions.ts';
import type { CreateClubInput, FinishedMatch, GameBackend, QuizAnswered, QuizAsked, StartedMatch } from './backend.ts';
import { clearAll, newId, randomSeed, readJson, removeKey, writeJson } from './storage.ts';

/** Banco do quiz (com gabarito), carregado sob demanda na primeira pergunta. */
function loadQuizBank(): Promise<QuizQuestion[]> {
  return import('@/domain/quiz/bank.ts').then((m) => m.QUIZ_QUESTIONS);
}

const STATE_KEY = 'state';
const PENDING_KEY = 'pending-match';

interface PendingMatch {
  matchId: string;
  mode: MatchMode;
  opponent: Opponent;
  input: MatchInput;
  startedAt: string;
}

export class LocalBackend implements GameBackend {
  readonly kind = 'local' as const;
  readonly catalog: Catalog;
  private state: GameState | null = null;
  /** resultado da verificação do ledger no último carregamento */
  ledgerOk = true;
  private readonly clock: () => Date;

  constructor(opts: { catalog?: Catalog; clock?: () => Date } = {}) {
    this.catalog = opts.catalog ?? demoCatalog();
    this.clock = opts.clock ?? (() => new Date());
  }

  private ctx(): game.Ctx {
    return { catalog: this.catalog, now: this.clock(), newId };
  }

  private commit(next: GameState): GameState {
    this.state = next;
    if (!writeJson(STATE_KEY, next)) throw new GameError('ERRO_SERVIDOR', 'Não foi possível salvar o progresso neste aparelho.');
    return next;
  }

  private current(): GameState {
    if (!this.state) throw new GameError('ERRO_SERVIDOR', 'Nenhum clube criado.');
    return this.state;
  }

  async load(): Promise<GameState | null> {
    const saved = readJson<GameState>(STATE_KEY);
    if (!saved || saved.schemaVersion !== 1) return null;
    this.ledgerOk = verifyLedger(saved.wallet).ok;
    // remove cartas de jogadores que não existem mais no catálogo (ex.: catálogo atualizado)
    const cards = saved.cards.filter((c) => this.catalog.get(c.playerId));
    let next = game.refreshDaily({ ...saved, cards }, this.clock());
    next = game.evaluateAchievements(next, this.ctx());
    return this.commit(next);
  }

  async createClub(input: CreateClubInput): Promise<GameState> {
    return this.commit(game.createNewGame(input, this.ctx()));
  }

  async buy(playerId: string, requestId: string) {
    return this.commit(game.buyPlayer(this.current(), playerId, requestId, this.ctx()));
  }

  async sell(cardId: string, requestId: string) {
    return this.commit(game.sellCard(this.current(), cardId, requestId, this.ctx()));
  }

  async saveLineup(lineup: Lineup) {
    return this.commit(game.saveLineup(this.current(), lineup, this.ctx()));
  }

  async buyPack(type: PackType, requestId: string) {
    return this.commit(game.buyPack(this.current(), type, requestId, this.ctx()));
  }

  async openPack(packId: string) {
    const { state, opened } = game.openPack(this.current(), packId, createRng(randomSeed()), this.ctx());
    return { state: this.commit(state), opened };
  }

  async exchangeDuplicate(playerId: string, mode: 'moedas' | 'evoluir') {
    return this.commit(game.exchangeDuplicate(this.current(), playerId, mode, this.ctx()));
  }

  async claimMission(missionId: string) {
    return this.commit(game.claimMission(game.refreshDaily(this.current(), this.clock()), missionId, this.ctx()));
  }

  async claimAchievement(id: string) {
    return this.commit(game.claimAchievement(this.current(), id, this.ctx()));
  }

  async claimCollection(id: string) {
    return this.commit(game.claimCollection(this.current(), id, this.ctx()));
  }

  async startMatch(opponentId: string, mode: MatchMode): Promise<StartedMatch> {
    const opponent = getOpponent(opponentId, this.catalog);
    if (!opponent) throw new GameError('PARTIDA_INVALIDA', 'Adversário não encontrado.');
    const input: MatchInput = { seed: randomSeed(), home: game.buildHomeSnapshot(this.current(), this.catalog), away: opponentSnapshot(opponent, this.catalog) };
    createMatch(input); // valida os times
    // partida anterior não terminada = W.O. (mesma regra do servidor)
    const previous = readJson<PendingMatch>(PENDING_KEY);
    if (previous) {
      this.commit(game.recordAbandonedMatch(this.current(), { matchId: previous.matchId, mode: previous.mode, opponentId: previous.opponent.id, opponentName: previous.opponent.name }, this.ctx()));
    }
    const pending: PendingMatch = { matchId: newId(), mode, opponent, input, startedAt: this.clock().toISOString() };
    writeJson(PENDING_KEY, pending);
    return { matchId: pending.matchId, mode, opponent, input };
  }

  async finishMatch(matchId: string, decisions: Decision[]): Promise<FinishedMatch> {
    const pending = readJson<PendingMatch>(PENDING_KEY);
    if (!pending || pending.matchId !== matchId) throw new GameError('PARTIDA_INVALIDA', 'Esta partida não está em andamento.');
    // reexecuta o motor com o seed guardado no início (mesma lógica do servidor)
    const result = simulateMatch(pending.input, decisions);
    removeKey(PENDING_KEY);
    const applied = game.applyMatchResult(
      this.current(),
      { matchId, mode: pending.mode, opponentId: pending.opponent.id, opponentName: pending.opponent.name, difficulty: pending.opponent.difficulty, result, validated: false },
      createRng(randomSeed()),
      this.ctx(),
    );
    const state = this.commit(applied.state);
    return { state, result, coins: state.matches[0]!.coins, levelUps: applied.levelUps, validated: false };
  }

  async quizNext(subject: QuizSubject | null, level: QuizLevel): Promise<QuizAsked> {
    const bank = await loadQuizBank();
    const r = game.quizNext(this.current(), subject, level, bank, createRng(randomSeed()), this.ctx());
    return { ...r, state: this.commit(r.state) };
  }

  async quizAnswer(attemptId: string, choice: number): Promise<QuizAnswered> {
    const bank = await loadQuizBank();
    const r = game.quizAnswer(this.current(), attemptId, choice, bank, createRng(randomSeed()), this.ctx());
    return { state: this.commit(r.state), result: r.result };
  }

  async penaltyStart(opponentId: string) {
    return this.commit(game.penaltyStart(this.current(), opponentId, randomSeed(), this.ctx()));
  }

  async penaltyKick(sessionId: string, choice: number) {
    const r = game.penaltyKick(this.current(), sessionId, choice, this.ctx());
    return { state: this.commit(r.state), result: r.result };
  }

  async exportData() {
    return { exportadoEm: this.clock().toISOString(), modo: 'demonstracao-local', estado: this.state, responsavel: readJson('guardian') };
  }

  async deleteAllData() {
    this.state = null;
    clearAll();
  }
}

