/**
 * MODO ONLINE — Supabase.
 *
 * O app NUNCA escreve direto nas tabelas de saldo, cartas ou partidas: RLS bloqueia.
 * Toda operação passa por funções RPC (security definer) que validam as regras no
 * Postgres dentro de uma transação, e a partida é revalidada pela Edge Function
 * `finish-match`, que reexecuta o motor com o seed gerado no servidor.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { Catalog } from '@/domain/catalog/index.ts';
import { rowToPlayer, type PlayerRow } from '@/domain/catalog/db-row.ts';
import { GameError, gameErrorFromMessage } from '@/domain/errors.ts';
import type { Decision, MatchInput, MatchResult } from '@/domain/match/engine.ts';
import type { Opponent } from '@/domain/opponents.ts';
import type { GameState, Lineup, MatchMode, OpenedPack } from '@/domain/types.ts';
import type { QuizLevel, QuizPrompt, QuizSubject } from '@/domain/quiz/questions.ts';
import type { CreateClubInput, FinishedMatch, GameBackend, QuizAnswered, QuizAsked, StartedMatch } from './backend.ts';
import { CONSENT_VERSION } from './config.ts';

export class SupabaseBackend implements GameBackend {
  readonly kind = 'cloud' as const;
  readonly catalog: Catalog;
  private readonly sb: SupabaseClient;

  private constructor(sb: SupabaseClient, catalog: Catalog) {
    this.sb = sb;
    this.catalog = catalog;
  }

  static async create(sb: SupabaseClient): Promise<SupabaseBackend> {
    const rows: PlayerRow[] = [];
    // paginação (o PostgREST limita o tamanho da página)
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('players').select('*').order('id').range(from, from + 999);
      if (error) throw new GameError('ERRO_SERVIDOR', `Não foi possível carregar o catálogo: ${error.message}`);
      rows.push(...((data ?? []) as PlayerRow[]));
      if (!data || data.length < 1000) break;
    }
    if (rows.length === 0) throw new GameError('ERRO_SERVIDOR', 'O catálogo de jogadores está vazio. Rode o seed (supabase/seed.sql).');
    return new SupabaseBackend(sb, new Catalog(rows.map(rowToPlayer)));
  }

  private async rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.sb.rpc(fn, args);
    if (error) throw gameErrorFromMessage(error.message);
    return data as T;
  }

  async load(): Promise<GameState | null> {
    return this.rpc<GameState | null>('get_game_state');
  }

  async createClub(input: CreateClubInput) {
    return this.rpc<GameState>('create_club', {
      p_nickname: input.nickname,
      p_club_name: input.identity.name,
      p_short_name: input.identity.shortName,
      p_primary: input.identity.primary,
      p_secondary: input.identity.secondary,
      p_crest: input.identity.crest,
      p_symbol: input.identity.symbol,
      p_consent_version: CONSENT_VERSION,
    });
  }

  buy(playerId: string, requestId: string) {
    return this.rpc<GameState>('market_buy', { p_player_id: playerId, p_request_id: requestId });
  }

  sell(cardId: string, requestId: string) {
    return this.rpc<GameState>('market_sell', { p_card_id: cardId, p_request_id: requestId });
  }

  saveLineup(l: Lineup) {
    return this.rpc<GameState>('save_lineup', {
      p_formation_id: l.formationId,
      p_starters: l.starters,
      p_bench: l.bench,
      p_captain: l.captainId,
      p_penalty: l.penaltyTakerId,
      p_free_kick: l.freeKickTakerId,
      p_corner: l.cornerTakerId,
    });
  }

  openPack(packId: string) {
    return this.rpc<{ state: GameState; opened: OpenedPack }>('open_pack', { p_reward_id: packId });
  }

  exchangeDuplicate(playerId: string, mode: 'moedas' | 'evoluir') {
    return this.rpc<GameState>('exchange_duplicate', { p_player_id: playerId, p_mode: mode });
  }

  claimMission(missionId: string) {
    return this.rpc<GameState>('claim_mission', { p_mission_id: missionId });
  }

  claimAchievement(id: string) {
    return this.rpc<GameState>('claim_achievement', { p_achievement_id: id });
  }

  claimCollection(id: string) {
    return this.rpc<GameState>('claim_collection', { p_collection_id: id });
  }

  /** Chama uma Edge Function e converte o erro "CODIGO: mensagem" em GameError. */
  private async invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.sb.functions.invoke(fn, { body });
    if (error) {
      let message = error.message;
      try {
        const ctx = (error as { context?: Response }).context;
        if (ctx) message = ((await ctx.json()) as { error?: string }).error ?? message;
      } catch {
        /* mantém a mensagem original */
      }
      throw gameErrorFromMessage(message);
    }
    return data as T;
  }

  /** A partida é criada pela Edge Function (o servidor monta os dois times e sorteia o seed). */
  async startMatch(opponentId: string, mode: MatchMode): Promise<StartedMatch> {
    const r = await this.invoke<{ matchId: string; input: MatchInput; opponent: Opponent }>('start-match', { opponentId, mode });
    return { matchId: r.matchId, mode, opponent: r.opponent, input: r.input };
  }

  /** O servidor reexecuta o motor com o seed guardado e as decisões enviadas: o placar não vem do aparelho. */
  async finishMatch(matchId: string, decisions: Decision[]): Promise<FinishedMatch> {
    const r = await this.invoke<{ state: GameState; result: MatchResult; coins: number }>('finish-match', { matchId, decisions });
    return { state: r.state, result: r.result, coins: r.coins, validated: true };
  }

  async quizNext(subject: QuizSubject | null, level: QuizLevel): Promise<QuizAsked> {
    const r = await this.rpc<{ state: GameState; attempt_id: string; question: QuizPrompt }>('quiz_next', { p_subject: subject, p_level: level });
    return { state: r.state, attemptId: r.attempt_id, question: r.question };
  }

  async quizAnswer(attemptId: string, choice: number): Promise<QuizAnswered> {
    return this.rpc<QuizAnswered>('quiz_answer', { p_attempt_id: attemptId, p_choice: choice });
  }

  exportData() {
    return this.rpc<unknown>('export_my_data');
  }

  async deleteAllData() {
    await this.rpc('delete_my_data');
    await this.sb.auth.signOut();
  }
}
