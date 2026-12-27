/**
 * Regras de negócio do CRAQUES FC aplicadas sobre o GameState.
 *
 * Todas as funções são PURAS (recebem o estado e devolvem um novo estado ou lançam GameError).
 * O LocalBackend executa estas funções no aparelho e salva o resultado.
 */
import { isForSale, type Catalog } from './catalog/index.ts';
import { STARTER_PLAYER_IDS } from './catalog/demo-catalog.ts';
import { ECONOMY, GOAL_BONUS, MATCH_REWARDS, MATCH_XP, MAX_CARD_LEVEL, WIN_PACK, clubXpForLevel, levelUpRarity, sellPrice, xpForLevel, type Difficulty } from './economy.ts';
import { GameError } from './errors.ts';
import { postEntry } from './ledger.ts';
import { PACKS, isLuckyCard, rollPack } from './packs.ts';
import { ACHIEVEMENTS, DAILY_MISSIONS, buildCollections, getMission, missionDay, type Reward } from './progression.ts';
import { createRng, type Rng } from './rng.ts';
import { stadiumLevel, nextStadiumLevel } from './stadium.ts';
import { ATTRIBUTE_LABEL, TRAINING_EFFECT, TRAINING_RULES, trainingOf, trainingQuality, type TrainingResult } from './training.ts';
import { ME, awaitingPenalties, createChampionship, getCompetition, myFixture, positionLabel, prizeFor, recordMyPenalties, recordMyScore, roundName, type Competition } from './championship.ts';
import { autoLineup, cardAttributes, computeChemistry, getFormation, removeFromLineup, resolveCards, teamOverall, validateLineup } from './squad.ts';
import { RARITY_LABEL } from './rarity.ts';
import type { MatchResult, TeamSnapshot } from './match/engine.ts';
import { getOpponent, listOpponents, type Opponent } from './opponents.ts';
import { PENALTY_RULES, emptyPenaltyState, penaltyTeam, playKick, shootoutStatus, type PenaltyKick, type PenaltySession, type PenaltyState, type ShootoutStatus } from './penalty.ts';
import { QUIZ_RULES, QUIZ_RECENT_LIMIT, QUIZ_ROUND_SIZE, QUIZ_ROUND_WIN, getQuestion, pickQuestion, pickPrizePlayer, pickRewardPlayer, quizOf } from './quiz/quiz.ts';
import { QUIZ_LEVEL_LABEL, QUIZ_SUBJECT_LABEL, toPrompt, type QuizLevel, type QuizPrompt, type QuizQuestion, type QuizSubject } from './quiz/questions.ts';
import { ATTRIBUTE_KEYS } from './types.ts';
import type {
  Attributes,
  CardOrigin,
  CardPrize,
  Championship,
  ClubIdentity,
  CompetitionId,
  GameState,
  HistoryEvent,
  LedgerKind,
  LevelUp,
  Lineup,
  MatchMode,
  MatchOutcome,
  MatchRecord,
  MissionMetric,
  OpenedPack,
  OwnedCard,
  PackItem,
  PackType,
} from './types.ts';

export interface Ctx {
  catalog: Catalog;
  now: Date;
  newId: () => string;
}

const HISTORY_LIMIT = 200;
const REQUESTS_LIMIT = 300;
const MATCHES_LIMIT = 60;

function iso(ctx: Ctx) {
  return ctx.now.toISOString();
}

function addHistory(s: GameState, ctx: Ctx, e: Omit<HistoryEvent, 'id' | 'at'>): GameState {
  const ev: HistoryEvent = { id: ctx.newId(), at: iso(ctx), ...e };
  return { ...s, history: [ev, ...s.history].slice(0, HISTORY_LIMIT) };
}

function credit(s: GameState, ctx: Ctx, amount: number, kind: LedgerKind, description: string, ref: string | null = null): GameState {
  if (amount === 0) return s;
  return { ...s, wallet: postEntry(s.wallet, { id: ctx.newId(), at: iso(ctx), amount, kind, description, ref }) };
}

function guardRequest(s: GameState, requestId: string): GameState {
  if (!requestId || requestId.length < 8) throw new GameError('VALOR_INVALIDO', 'Identificador da operação ausente.');
  if (s.processedRequests.includes(requestId)) throw new GameError('REQUISICAO_DUPLICADA');
  return { ...s, processedRequests: [requestId, ...s.processedRequests].slice(0, REQUESTS_LIMIT) };
}

function addToAlbum(s: GameState, ctx: Ctx, playerId: string, asDuplicate: boolean): GameState {
  const prev = s.album[playerId];
  const entry = prev
    ? { ...prev, total: prev.total + 1, duplicates: prev.duplicates + (asDuplicate ? 1 : 0) }
    : { firstAt: iso(ctx), total: 1, duplicates: asDuplicate ? 1 : 0 };
  return { ...s, album: { ...s.album, [playerId]: entry } };
}

/** Entrega uma figurinha: vira carta do elenco ou, se já tiver o jogador (ou o elenco estiver cheio), vai para as repetidas. */
function giveFigurinha(s: GameState, ctx: Ctx, playerId: string, origin: CardOrigin): { state: GameState; prize: CardPrize } {
  const isNew = !s.album[playerId];
  const duplicate = s.cards.some((c) => c.playerId === playerId) || s.cards.length >= ECONOMY.maxSquadSize;
  let next = s;
  if (!duplicate) {
    const card: OwnedCard = { id: ctx.newId(), playerId, origin, acquiredAt: iso(ctx), level: 1, xp: 0, pricePaid: 0 };
    next = { ...next, cards: [...next.cards, card] };
  }
  return { state: addToAlbum(next, ctx, playerId, duplicate), prize: { playerId, isNew, duplicate } };
}

/** Soma XP ao clube. Cada nível alcançado dá uma figurinha (raridade em `levelUpRarity`). */
export function giveClubXp(s: GameState, xp: number, rng: Rng, ctx: Ctx): { state: GameState; levelUps: LevelUp[] } {
  let next: GameState = { ...s, club: { ...s.club, xp: s.club.xp + xp } };
  const levelUps: LevelUp[] = [];
  while (next.club.xp >= clubXpForLevel(next.club.level)) {
    const level = next.club.level + 1;
    next = { ...next, club: { ...next.club, xp: next.club.xp - clubXpForLevel(next.club.level), level } };
    const player = pickPrizePlayer(levelUpRarity(level), ctx.catalog, next.album, rng);
    const given = giveFigurinha(next, ctx, player.id, 'nivel');
    levelUps.push({ level, ...given.prize });
    next = addHistory(given.state, ctx, {
      kind: 'clube',
      text: `O clube subiu para o nível ${level} e ganhou ${player.name} (${RARITY_LABEL[player.rarity]})${given.prize.duplicate ? ' — foi para as repetidas' : ''}`,
      playerId: player.id,
    });
  }
  return { state: next, levelUps };
}

export function bumpMission(s: GameState, metric: MissionMetric, amount: number): GameState {
  if (amount <= 0) return s;
  return {
    ...s,
    missions: s.missions.map((mp) => {
      const def = getMission(mp.missionId);
      if (!def || def.metric !== metric || mp.claimed) return mp;
      return { ...mp, progress: Math.min(def.target, mp.progress + amount) };
    }),
  };
}

function grantReward(s: GameState, ctx: Ctx, reward: Reward, kind: LedgerKind, origin: string): GameState {
  let next = s;
  if (reward.coins) next = credit(next, ctx, reward.coins, kind, origin);
  if (reward.pack) next = addPack(next, ctx, reward.pack, origin);
  return next;
}

export function addPack(s: GameState, ctx: Ctx, type: PackType, origin: string): GameState {
  const item: PackItem = { id: ctx.newId(), type, origin, earnedAt: iso(ctx) };
  return { ...s, packs: [...s.packs, item] };
}

/** Desbloqueia conquistas cujas condições foram atingidas (o resgate é manual). */
export function evaluateAchievements(s: GameState, ctx: Ctx): GameState {
  const ovr = teamOverall(s.lineup, resolveCards(s.cards, ctx.catalog));
  let changed = false;
  const achievements = { ...s.achievements };
  for (const a of ACHIEVEMENTS) {
    if (!achievements[a.id] && a.check(s, { teamOverall: ovr })) {
      achievements[a.id] = { unlockedAt: iso(ctx), claimed: false };
      changed = true;
    }
  }
  return changed ? { ...s, achievements } : s;
}

// ---------------------------------------------------------------------------
// Criação do clube
// ---------------------------------------------------------------------------

export function createNewGame(input: { nickname: string; identity: ClubIdentity }, ctx: Ctx): GameState {
  const nickname = input.nickname.trim();
  const name = input.identity.name.trim();
  if (nickname.length < 2 || nickname.length > 20) throw new GameError('VALOR_INVALIDO', 'O apelido precisa ter de 2 a 20 letras.');
  if (name.length < 3 || name.length > 30) throw new GameError('VALOR_INVALIDO', 'O nome do clube precisa ter de 3 a 30 letras.');
  const cards: OwnedCard[] = STARTER_PLAYER_IDS.map((playerId) => ({
    id: ctx.newId(),
    playerId,
    origin: 'inicial',
    acquiredAt: iso(ctx),
    level: 1,
    xp: 0,
    pricePaid: 0,
  }));
  const lineup = autoLineup('4-3-3', cards, ctx.catalog);
  let s: GameState = {
    schemaVersion: 1,
    profile: { nickname, createdAt: iso(ctx) },
    club: { ...input.identity, name, shortName: input.identity.shortName.trim().slice(0, 4).toUpperCase() || 'CFC', level: 1, xp: 0, foundedAt: iso(ctx) },
    stadium: { name: `Arena ${name}`, capacity: 5_000, level: 1 },
    cards,
    lineup,
    wallet: { balance: 0, ledger: [] },
    album: {},
    packs: [],
    packHistory: [],
    missionsDay: missionDay(ctx.now),
    missions: DAILY_MISSIONS.map((m) => ({ missionId: m.id, progress: 0, claimed: false })),
    achievements: {},
    collectionsClaimed: [],
    matches: [],
    history: [],
    stats: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, packsOpened: 0, bought: 0, sold: 0 },
    processedRequests: [],
  };
  s = credit(s, ctx, ECONOMY.initialCoins, 'inicial', 'Bônus de fundação do clube');
  s = addPack(s, ctx, 'prata', 'Presente de boas-vindas');
  s = addHistory(s, ctx, { kind: 'clube', text: `${name} foi fundado! 18 jogadores da academia assinaram contrato.` });
  return s;
}

// ---------------------------------------------------------------------------
// Missões diárias
// ---------------------------------------------------------------------------

export function refreshDaily(s: GameState, now: Date): GameState {
  const day = missionDay(now);
  if (s.missionsDay === day) {
    // missões novas (adicionadas numa atualização do jogo) entram no mesmo dia
    const missing = DAILY_MISSIONS.filter((m) => !s.missions.some((mp) => mp.missionId === m.id));
    return missing.length ? { ...s, missions: [...s.missions, ...missing.map((m) => ({ missionId: m.id, progress: 0, claimed: false }))] } : s;
  }
  return { ...s, missionsDay: day, missions: DAILY_MISSIONS.map((m) => ({ missionId: m.id, progress: 0, claimed: false })) };
}

export function claimMission(s: GameState, missionId: string, ctx: Ctx): GameState {
  const def = getMission(missionId);
  const mp = s.missions.find((m) => m.missionId === missionId);
  if (!def || !mp) throw new GameError('MISSAO_INVALIDA');
  if (mp.claimed) throw new GameError('RECOMPENSA_JA_RESGATADA');
  if (mp.progress < def.target) throw new GameError('MISSAO_NAO_CONCLUIDA');
  let next: GameState = { ...s, missions: s.missions.map((m) => (m.missionId === missionId ? { ...m, claimed: true } : m)) };
  next = grantReward(next, ctx, def.reward, 'missao', `Missão: ${def.title}`);
  return addHistory(next, ctx, { kind: 'missao', text: `Missão concluída: ${def.title}` });
}

export function claimAchievement(s: GameState, achievementId: string, ctx: Ctx): GameState {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  const st = s.achievements[achievementId];
  if (!def || !st) throw new GameError('MISSAO_INVALIDA', 'Conquista ainda não desbloqueada.');
  if (st.claimed) throw new GameError('RECOMPENSA_JA_RESGATADA');
  let next: GameState = { ...s, achievements: { ...s.achievements, [achievementId]: { ...st, claimed: true } } };
  next = grantReward(next, ctx, def.reward, 'conquista', `Conquista: ${def.title}`);
  return addHistory(next, ctx, { kind: 'conquista', text: `Conquista resgatada: ${def.title}` });
}

export function claimCollection(s: GameState, collectionId: string, ctx: Ctx): GameState {
  const def = buildCollections(ctx.catalog).find((c) => c.id === collectionId);
  if (!def) throw new GameError('MISSAO_INVALIDA', 'Coleção não encontrada.');
  if (s.collectionsClaimed.includes(collectionId)) throw new GameError('RECOMPENSA_JA_RESGATADA');
  if (!def.playerIds.every((id) => s.album[id])) throw new GameError('COLECAO_INCOMPLETA');
  let next: GameState = { ...s, collectionsClaimed: [...s.collectionsClaimed, collectionId] };
  next = grantReward(next, ctx, def.reward, 'colecao', `Coleção completa: ${def.title}`);
  return addHistory(next, ctx, { kind: 'colecao', text: `Coleção completa: ${def.title}!` });
}

// ---------------------------------------------------------------------------
// Mercado
// ---------------------------------------------------------------------------

export function buyPlayer(s: GameState, playerId: string, requestId: string, ctx: Ctx): GameState {
  const player = ctx.catalog.get(playerId);
  if (!player) throw new GameError('JOGADOR_INEXISTENTE');
  if (!isForSale(player)) throw new GameError('INDISPONIVEL_NO_MERCADO');
  if (s.cards.some((c) => c.playerId === playerId)) throw new GameError('JOGADOR_JA_NO_ELENCO');
  if (s.cards.length >= ECONOMY.maxSquadSize) throw new GameError('ELENCO_CHEIO');
  if (s.wallet.balance < player.marketValue) throw new GameError('SALDO_INSUFICIENTE');
  let next = guardRequest(s, requestId);
  const card: OwnedCard = { id: ctx.newId(), playerId, origin: 'mercado', acquiredAt: iso(ctx), level: 1, xp: 0, pricePaid: player.marketValue };
  next = credit(next, ctx, -player.marketValue, 'compra', `Contratação de ${player.name}`, card.id);
  next = { ...next, cards: [...next.cards, card], stats: { ...next.stats, bought: next.stats.bought + 1 } };
  if (next.lineup.bench.length < ECONOMY.maxBench) next = { ...next, lineup: { ...next.lineup, bench: [...next.lineup.bench, card.id] } };
  next = addToAlbum(next, ctx, playerId, false);
  next = bumpMission(next, 'mercado', 1);
  next = addHistory(next, ctx, { kind: 'compra', text: `Contratou ${player.name} (${player.overall}) por ${player.marketValue.toLocaleString('pt-BR')} moedas`, cardId: card.id, playerId });
  return evaluateAchievements(next, ctx);
}

export function cardSellPrice(card: OwnedCard, ctx: Pick<Ctx, 'catalog'>): number {
  return sellPrice(ctx.catalog.require(card.playerId).marketValue, card.level);
}

export function sellCard(s: GameState, cardId: string, requestId: string, ctx: Ctx): GameState {
  const card = s.cards.find((c) => c.id === cardId);
  if (!card) throw new GameError('CARTA_INEXISTENTE');
  if (s.lineup.starters.includes(cardId)) throw new GameError('CARTA_NA_ESCALACAO');
  if (s.cards.length - 1 < ECONOMY.minSquadSize) throw new GameError('ELENCO_MINIMO');
  const player = ctx.catalog.require(card.playerId);
  const price = cardSellPrice(card, ctx);
  let next = guardRequest(s, requestId);
  next = { ...next, cards: next.cards.filter((c) => c.id !== cardId), lineup: removeFromLineup(next.lineup, cardId), stats: { ...next.stats, sold: next.stats.sold + 1 } };
  next = credit(next, ctx, price, 'venda', `Venda de ${player.name}`, cardId);
  next = bumpMission(next, 'mercado', 1);
  next = addHistory(next, ctx, { kind: 'venda', text: `Vendeu ${player.name} por ${price.toLocaleString('pt-BR')} moedas`, cardId, playerId: player.id });
  return evaluateAchievements(next, ctx);
}

// ---------------------------------------------------------------------------
// Escalação
// ---------------------------------------------------------------------------

export function saveLineup(s: GameState, lineup: Lineup, ctx: Ctx): GameState {
  validateLineup(lineup, s.cards);
  let next: GameState = { ...s, lineup: { ...lineup, starters: [...lineup.starters], bench: [...lineup.bench] } };
  next = bumpMission(next, 'escalacao', 1);
  return evaluateAchievements(next, ctx);
}

// ---------------------------------------------------------------------------
// Pacotes e repetidas
// ---------------------------------------------------------------------------

/** Compra um pacote com as moedas do jogo. Ele vai para "meus pacotes" e é aberto depois. */
export function buyPack(s: GameState, type: PackType, requestId: string, ctx: Ctx): GameState {
  const def = Object.hasOwn(PACKS, type) ? PACKS[type] : undefined;
  if (!def) throw new GameError('PACOTE_INEXISTENTE');
  if (s.wallet.balance < def.price) throw new GameError('SALDO_INSUFICIENTE');
  let next = guardRequest(s, requestId);
  next = addPack(next, ctx, type, 'Comprado com moedas');
  next = credit(next, ctx, -def.price, 'compra', `Compra: ${def.name}`, next.packs[next.packs.length - 1]!.id);
  return addHistory(next, ctx, { kind: 'compra', text: `Comprou um ${def.name} por ${def.price.toLocaleString('pt-BR')} moedas` });
}

export function openPack(s: GameState, packId: string, rng: Rng, ctx: Ctx): { state: GameState; opened: OpenedPack } {
  const pack = s.packs.find((p) => p.id === packId);
  if (!pack) throw new GameError('PACOTE_INEXISTENTE');
  const players = rollPack(pack.type, ctx.catalog, rng);
  let next: GameState = { ...s, packs: s.packs.filter((p) => p.id !== packId) };
  const result: OpenedPack['players'] = [];
  for (const p of players) {
    const isNew = !next.album[p.id];
    const owned = next.cards.some((c) => c.playerId === p.id);
    if (!owned && next.cards.length < ECONOMY.maxSquadSize) {
      const card: OwnedCard = { id: ctx.newId(), playerId: p.id, origin: 'pacote', acquiredAt: iso(ctx), level: 1, xp: 0, pricePaid: 0 };
      next = { ...next, cards: [...next.cards, card] };
      next = addToAlbum(next, ctx, p.id, false);
    } else {
      next = addToAlbum(next, ctx, p.id, true);
    }
    result.push({ playerId: p.id, isNew, lucky: isLuckyCard(pack.type, p) });
  }
  const opened: OpenedPack = { id: pack.id, type: pack.type, openedAt: iso(ctx), players: result };
  next = { ...next, packHistory: [opened, ...next.packHistory].slice(0, 30), stats: { ...next.stats, packsOpened: next.stats.packsOpened + 1 } };
  next = bumpMission(next, 'pacotes', 1);
  const best = players[players.length - 1]!;
  next = addHistory(next, ctx, { kind: 'pacote', text: `Abriu ${pack.type === 'lendario' ? 'um pacote Lendário' : `um pacote ${pack.type[0]!.toUpperCase()}${pack.type.slice(1)}`}: destaque ${best.name} (${RARITY_LABEL[best.rarity]})${isLuckyCard(pack.type, best) ? ' — veio com sorte!' : ''}`, playerId: best.id });
  return { state: evaluateAchievements(next, ctx), opened };
}

export function exchangeDuplicate(s: GameState, playerId: string, mode: 'moedas' | 'evoluir', ctx: Ctx): GameState {
  const entry = s.album[playerId];
  if (!entry || entry.duplicates <= 0) throw new GameError('SEM_REPETIDAS');
  const player = ctx.catalog.require(playerId);
  let next: GameState = { ...s, album: { ...s.album, [playerId]: { ...entry, duplicates: entry.duplicates - 1 } } };
  if (mode === 'moedas') {
    const coins = ECONOMY.duplicateCoins[player.rarity];
    next = credit(next, ctx, coins, 'repetida', `Troca de repetida: ${player.name}`);
    return addHistory(next, ctx, { kind: 'colecao', text: `Trocou a repetida de ${player.name} por ${coins} moedas`, playerId });
  }
  const card = next.cards.find((c) => c.playerId === playerId);
  if (!card) throw new GameError('CARTA_INEXISTENTE', 'Você precisa ter este jogador no elenco para evoluí-lo.');
  next = giveCardXp(next, ctx, card.id, ECONOMY.duplicateXp[player.rarity]);
  return addHistory(next, ctx, { kind: 'evolucao', text: `Usou uma repetida para evoluir ${player.name}`, cardId: card.id, playerId });
}

export function giveCardXp(s: GameState, ctx: Ctx, cardId: string, xp: number): GameState {
  let history: Omit<HistoryEvent, 'id' | 'at'>[] = [];
  const cards = s.cards.map((c) => {
    if (c.id !== cardId) return c;
    let level = c.level;
    let total = c.xp + xp;
    while (level < MAX_CARD_LEVEL && total >= xpForLevel(level)) {
      total -= xpForLevel(level);
      level += 1;
      const p = ctx.catalog.get(c.playerId);
      history = [...history, { kind: 'evolucao', text: `${p?.name ?? 'Jogador'} subiu para o nível ${level}!`, cardId: c.id, playerId: c.playerId }];
    }
    if (level >= MAX_CARD_LEVEL) total = 0;
    return { ...c, level, xp: total };
  });
  let next: GameState = { ...s, cards };
  for (const h of history) next = addHistory(next, ctx, h);
  return next;
}

// ---------------------------------------------------------------------------
// Partidas
// ---------------------------------------------------------------------------

/** Snapshot do time do usuário para o motor (titulares + reservas). Em casa, a torcida empurra (nível do estádio). */
export function buildHomeSnapshot(s: GameState, catalog: Catalog, atHome = true): TeamSnapshot {
  const resolved = resolveCards(s.cards, catalog);
  if (s.lineup.starters.some((x) => x === null || !resolved.has(x))) throw new GameError('ESCALACAO_INVALIDA', 'Complete os 11 titulares antes de jogar.');
  getFormation(s.lineup.formationId);
  const snap = (id: string) => {
    const rc = resolved.get(id)!;
    return { cardId: id, name: rc.player.name, position: rc.player.position, overall: rc.overall, attributes: cardAttributes(rc.player, rc.card) };
  };
  return {
    name: s.club.name,
    formationId: s.lineup.formationId,
    strategy: 'equilibrado',
    chemistry: computeChemistry(s.lineup, resolved).total,
    boost: atHome ? stadiumLevel(s.stadium.level).boost : 1,
    starters: s.lineup.starters.map((id) => snap(id!)),
    bench: s.lineup.bench.filter((id) => resolved.has(id)).map(snap),
    captainId: s.lineup.captainId,
    penaltyTakerId: s.lineup.penaltyTakerId,
    freeKickTakerId: s.lineup.freeKickTakerId,
    cornerTakerId: s.lineup.cornerTakerId,
  };
}

export function outcomeOf(goalsFor: number, goalsAgainst: number): MatchOutcome {
  return goalsFor > goalsAgainst ? 'vitoria' : goalsFor === goalsAgainst ? 'empate' : 'derrota';
}

/** Moedas ganhas numa partida (mesma fórmula da função SQL finish_match). */
export function matchCoins(difficulty: Difficulty, goalsFor: number, goalsAgainst: number): number {
  return MATCH_REWARDS[difficulty][outcomeOf(goalsFor, goalsAgainst)] + Math.min(goalsFor, 6) * GOAL_BONUS;
}

export function applyMatchResult(
  s: GameState,
  args: { matchId: string; mode: MatchMode; opponentId: string; opponentName: string; difficulty: Difficulty; result: MatchResult; validated: boolean; /** padrão: em casa */ atHome?: boolean; competition?: string },
  rng: Rng,
  ctx: Ctx,
): { state: GameState; levelUps: LevelUp[]; gate: number } {
  if (s.matches.some((m) => m.id === args.matchId)) throw new GameError('REQUISICAO_DUPLICADA');
  const { result } = args;
  const gf = result.homeGoals;
  const ga = result.awayGoals;
  const outcome = outcomeOf(gf, ga);
  const coins = matchCoins(args.difficulty, gf, ga);
  const record: MatchRecord = {
    id: args.matchId,
    playedAt: iso(ctx),
    mode: args.mode,
    opponentId: args.opponentId,
    opponentName: args.opponentName,
    goalsFor: gf,
    goalsAgainst: ga,
    outcome,
    coins,
    mvpName: result.mvp.name,
    validated: args.validated,
    ...(args.competition ? { competition: args.competition } : {}),
  };
  const gate = (args.atHome ?? true) ? stadiumLevel(s.stadium.level).gate : 0;
  let next: GameState = {
    ...s,
    matches: [record, ...s.matches].slice(0, MATCHES_LIMIT),
    stats: {
      ...s.stats,
      played: s.stats.played + 1,
      wins: s.stats.wins + (outcome === 'vitoria' ? 1 : 0),
      draws: s.stats.draws + (outcome === 'empate' ? 1 : 0),
      losses: s.stats.losses + (outcome === 'derrota' ? 1 : 0),
      goalsFor: s.stats.goalsFor + gf,
      goalsAgainst: s.stats.goalsAgainst + ga,
    },
  };
  const label = outcome === 'vitoria' ? 'Vitória' : outcome === 'empate' ? 'Empate' : 'Derrota';
  next = credit(next, ctx, coins, 'partida', `${label} ${gf}x${ga} contra ${args.opponentName}`, args.matchId);
  next = credit(next, ctx, gate, 'estadio', `Bilheteria: ${s.stadium.name}`, args.matchId);
  // XP para quem jogou + bônus pelos gols
  const xp = MATCH_XP[outcome];
  for (const line of result.players) {
    if (line.side !== 'home' || line.minutes <= 0) continue;
    if (!next.cards.some((c) => c.id === line.cardId)) continue;
    next = giveCardXp(next, ctx, line.cardId, xp + line.goals * 10 + line.assists * 5);
  }
  const pack = outcome === 'vitoria' ? WIN_PACK[args.difficulty] : undefined;
  if (pack) next = addPack(next, ctx, pack, `Vitória sobre ${args.opponentName}`);
  next = bumpMission(next, 'partidas', 1);
  if (outcome === 'vitoria') next = bumpMission(next, 'vitorias', 1);
  next = bumpMission(next, 'gols', gf);
  next = addHistory(next, ctx, { kind: 'partida', text: `${label}: ${s.club.name} ${gf} x ${ga} ${args.opponentName} (+${coins} moedas)` });
  // XP do clube (subir de nível dá figurinha)
  const leveled = giveClubXp(next, xp, rng, ctx);
  return { state: evaluateAchievements(leveled.state, ctx), levelUps: leveled.levelUps, gate };
}

// ---------------------------------------------------------------------------
// Quiz Escolar
// ---------------------------------------------------------------------------

export interface QuizAnswerResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  /** respostas da rodada até aqui; com a última pergunta, `finished` */
  round: { results: boolean[]; correct: number; finished: boolean };
  /** carta ganha: só na última pergunta da rodada, para quem acertou a maioria */
  reward: { playerId: string; isNew: boolean; duplicate: boolean } | null;
}

/**
 * Próxima pergunta da rodada. Mesmo nível e matéria continuam a rodada em andamento, inclusive com a
 * mesma pergunta em aberto; outro nível ou matéria começa uma rodada nova.
 * `bank` é injetado (o gabarito não é importado aqui para não ir ao bundle do modo online).
 */
export function quizNext(s: GameState, subject: QuizSubject | null, level: QuizLevel, bank: QuizQuestion[], rng: Rng, ctx: Ctx): { state: GameState; attemptId: string; question: QuizPrompt } {
  if (!QUIZ_RULES[level]) throw new GameError('VALOR_INVALIDO', 'Nível inválido.');
  if (subject !== null && !QUIZ_SUBJECT_LABEL[subject]) throw new GameError('VALOR_INVALIDO', 'Matéria inválida.');
  const quiz = quizOf(s, ctx.now);
  const current = quiz.round && quiz.round.level === level && quiz.round.subject === subject ? quiz.round : null;
  const open = current && quiz.pending ? getQuestion(quiz.pending.questionId, bank) : undefined;
  if (open) return { state: { ...s, quiz }, attemptId: quiz.pending!.attemptId, question: toPrompt(open) };
  const q = pickQuestion(subject, level, quiz.recent, rng, bank);
  const attemptId = ctx.newId();
  const levels = { ...quiz.levels, [level]: { ...quiz.levels[level], attempts: quiz.levels[level].attempts + 1 } };
  const next: GameState = {
    ...s,
    quiz: {
      ...quiz,
      levels,
      round: current ?? { level, subject, results: [] },
      pending: { attemptId, questionId: q.id, askedAt: iso(ctx) },
      recent: [q.id, ...quiz.recent.filter((id) => id !== q.id)].slice(0, QUIZ_RECENT_LIMIT),
      // pergunta anterior sem resposta conta como respondida (errada)
      totalAnswered: quiz.totalAnswered + (quiz.pending ? 1 : 0),
    },
  };
  return { state: next, attemptId, question: toPrompt(q) };
}

/** Confere a resposta (uma única vez por tentativa) e entrega o prêmio. */
export function quizAnswer(s: GameState, attemptId: string, choice: number, bank: QuizQuestion[], rng: Rng, ctx: Ctx): { state: GameState; result: QuizAnswerResult } {
  const quiz = quizOf(s, ctx.now);
  if (!quiz.pending || quiz.pending.attemptId !== attemptId) throw new GameError('QUIZ_INVALIDO', 'Esta pergunta já foi respondida ou expirou. Peça uma nova!');
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new GameError('VALOR_INVALIDO', 'Resposta inválida.');
  const q = getQuestion(quiz.pending.questionId, bank);
  if (!q) throw new GameError('QUIZ_INVALIDO');
  const correct = choice === q.answer;
  const lvl = quiz.levels[q.level];
  const results = [...(quiz.round?.results ?? []), correct];
  const hits = results.filter(Boolean).length;
  const finished = results.length >= QUIZ_ROUND_SIZE;
  const canWin = finished && hits >= QUIZ_ROUND_WIN;
  let next: GameState = {
    ...s,
    quiz: {
      ...quiz,
      pending: null,
      round: finished ? null : { level: q.level, subject: quiz.round ? quiz.round.subject : q.subject, results },
      totalAnswered: quiz.totalAnswered + 1,
      totalCorrect: quiz.totalCorrect + (correct ? 1 : 0),
      levels: { ...quiz.levels, [q.level]: { ...lvl, correct: lvl.correct + (correct ? 1 : 0), prizes: lvl.prizes + (canWin ? 1 : 0) } },
    },
  };
  let reward: QuizAnswerResult['reward'] = null;
  if (canWin) {
    const p = pickRewardPlayer(q.level, ctx.catalog, next.album, rng);
    const given = giveFigurinha(next, ctx, p.id, 'quiz');
    next = given.state;
    reward = given.prize;
    const { duplicate } = given.prize;
    next = addHistory(next, ctx, {
      kind: 'quiz',
      text: `Acertou ${hits} de ${QUIZ_ROUND_SIZE} no quiz ${QUIZ_LEVEL_LABEL[q.level]} e ganhou ${p.name} (${RARITY_LABEL[p.rarity]})${duplicate ? ' — foi para as repetidas' : ''}`,
      playerId: p.id,
    });
  }
  if (correct) next = bumpMission(next, 'quiz', 1);
  return {
    state: evaluateAchievements(next, ctx),
    result: { correct, correctIndex: q.answer, explanation: q.explanation, round: { results, correct: hits, finished }, reward },
  };
}

// ---------------------------------------------------------------------------
// Partida abandonada (W.O.)
// ---------------------------------------------------------------------------

/**
 * Uma partida iniciada e não terminada conta como derrota por W.O. (0 x 3, sem prêmio).
 * Impede "reiniciar até ganhar" — a mesma regra roda no servidor (match_start).
 */
export function recordAbandonedMatch(s: GameState, args: { matchId: string; mode: MatchMode; opponentId: string; opponentName: string }, ctx: Ctx): GameState {
  if (s.matches.some((m) => m.id === args.matchId)) return s;
  const record: MatchRecord = { id: args.matchId, playedAt: iso(ctx), mode: args.mode, opponentId: args.opponentId, opponentName: args.opponentName, goalsFor: 0, goalsAgainst: 3, outcome: 'derrota', coins: 0, mvpName: 'W.O.', validated: false };
  const next: GameState = {
    ...s,
    matches: [record, ...s.matches].slice(0, MATCHES_LIMIT),
    stats: { ...s.stats, played: s.stats.played + 1, losses: s.stats.losses + 1, goalsAgainst: s.stats.goalsAgainst + 3 },
  };
  return addHistory(next, ctx, { kind: 'partida', text: `Partida abandonada contra ${args.opponentName} (W.O. 0 x 3)` });
}

// ---------------------------------------------------------------------------
// Disputa de pênaltis
// ---------------------------------------------------------------------------

/** Estado dos pênaltis, zerando o contador de prêmios quando muda o dia. */
export function penaltyOf(s: GameState, now: Date): PenaltyState {
  const day = missionDay(now);
  const p = s.penalty ?? emptyPenaltyState(day);
  return p.day === day ? p : { ...p, day, rewardedToday: 0 };
}

export interface PenaltyKickResult {
  /** desempate de campeonato: o que aconteceu com a criança na competição */
  championship?: ChampionshipUpdate;
  kick: PenaltyKick;
  /** disputa como ficou depois da cobrança (também quando terminou) */
  session: PenaltySession;
  status: ShootoutStatus;
  /** moedas ganhas ao terminar (0 se perdeu ou se o limite do dia acabou) */
  coins: number;
}

function newPenaltySession(s: GameState, opp: Opponent, seed: number, ctx: Ctx, tie?: CompetitionId): PenaltySession {
  const away = penaltyTeam(
    opp.name,
    opp.kit,
    ctx.catalog.players.filter((x) => x.club === opp.name && x.category === 'atual').map((x) => ({ playerId: x.id })),
    ctx.catalog,
  );
  const home = penaltyTeam(s.club.name, [s.club.primary, s.club.secondary], s.cards, ctx.catalog);
  return { id: ctx.newId(), startedAt: iso(ctx), opponentId: opp.id, difficulty: opp.difficulty, seed: seed >>> 0, home, away, kicks: [], ...(tie ? { tie } : {}) };
}

/** Começa uma disputa. Uma disputa anterior sem terminar conta como derrota. */
export function penaltyStart(s: GameState, opponentId: string, seed: number, ctx: Ctx): GameState {
  const opp = getOpponent(opponentId, ctx.catalog);
  if (!opp) throw new GameError('PARTIDA_INVALIDA', 'Adversário não encontrado.');
  const p = penaltyOf(s, ctx.now);
  if (p.pending?.tie) throw new GameError('PENALTI_INVALIDO', 'Termine primeiro os pênaltis do campeonato!');
  const session = newPenaltySession(s, opp, seed, ctx);
  let next: GameState = { ...s, penalty: { ...p, played: p.played + (p.pending ? 1 : 0), pending: session } };
  if (p.pending) {
    next = addHistory(next, ctx, { kind: 'penaltis', text: `Disputa de pênaltis contra ${p.pending.away.name} abandonada (contou como derrota)` });
  }
  return next;
}

/** Cobra o próximo pênalti da disputa em andamento. */
export function penaltyKick(s: GameState, sessionId: string, choice: number, ctx: Ctx): { state: GameState; result: PenaltyKickResult } {
  const p = penaltyOf(s, ctx.now);
  const session = p.pending;
  if (!session || session.id !== sessionId) throw new GameError('PENALTI_INVALIDO');
  const before = shootoutStatus(session.kicks);
  if (before.finished || !before.next) throw new GameError('PENALTI_INVALIDO');
  const max = before.next === 'casa' ? 5 : 2;
  if (!Number.isInteger(choice) || choice < 0 || choice > max) throw new GameError('VALOR_INVALIDO', 'Escolha inválida.');
  const kick = playKick(session, choice);
  const updated: PenaltySession = { ...session, kicks: [...session.kicks, kick] };
  const status = shootoutStatus(updated.kicks);
  if (!status.finished) {
    return { state: { ...s, penalty: { ...p, pending: updated } }, result: { kick, session: updated, status, coins: 0 } };
  }
  if (session.tie) {
    // empate depois de todas as cobranças: sorteio já definido pelo seed da disputa
    const tied = status.homeGoals === status.awayGoals;
    const extra = tied ? (session.seed % 2 === 0 ? [1, 0] : [0, 1]) : [0, 0];
    const settled = settleChampionshipPenalties({ ...s, penalty: { ...p, pending: null } }, session.tie, status.homeGoals + extra[0]!, status.awayGoals + extra[1]!, createRng(session.seed), ctx);
    return { state: settled.state, result: { kick, session: updated, status, coins: 0, championship: settled.update } };
  }
  const won = status.outcome === 'vitoria';
  const coins = won && p.rewardedToday < PENALTY_RULES.rewardedWinsPerDay ? PENALTY_RULES.winCoins : 0;
  let next: GameState = {
    ...s,
    penalty: { ...p, pending: null, played: p.played + 1, wins: p.wins + (won ? 1 : 0), rewardedToday: p.rewardedToday + (coins > 0 ? 1 : 0) },
  };
  const score = `${status.homeGoals} x ${status.awayGoals}`;
  next = credit(next, ctx, coins, 'penaltis', `Vitória nos pênaltis contra ${updated.away.name} (${score})`, updated.id);
  next = addHistory(next, ctx, {
    kind: 'penaltis',
    text:
      status.outcome === 'vitoria'
        ? `Venceu ${updated.away.name} nos pênaltis por ${score}${coins ? ` e ganhou ${coins} moedas` : ' (prêmios de hoje já resgatados)'}`
        : status.outcome === 'derrota'
          ? `Perdeu para ${updated.away.name} nos pênaltis por ${score}`
          : `Empate sem fim contra ${updated.away.name} nos pênaltis (${score})`,
  });
  return { state: next, result: { kick, session: updated, status, coins } };
}

// ---------------------------------------------------------------------------
// Centro de treinamento
// ---------------------------------------------------------------------------

/** Treina uma carta. `accuracy` (0–100) é a mira no minijogo: quanto mais perto do centro, melhor. */
export function trainCard(s: GameState, cardId: string, attribute: keyof Attributes, accuracy: number, ctx: Ctx): { state: GameState; result: TrainingResult } {
  const card = s.cards.find((c) => c.id === cardId);
  if (!card) throw new GameError('CARTA_INEXISTENTE');
  if (!ATTRIBUTE_KEYS.includes(attribute)) throw new GameError('VALOR_INVALIDO', 'Escolha um atributo para treinar.');
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) throw new GameError('VALOR_INVALIDO', 'Treino inválido.');
  const t = trainingOf(s, ctx.now);
  if (t.trained.length >= TRAINING_RULES.perDay) throw new GameError('TREINO_INDISPONIVEL', 'Os treinos de hoje acabaram. Volte amanhã!');
  if (t.trained.includes(cardId)) throw new GameError('TREINO_INDISPONIVEL');
  const player = ctx.catalog.require(card.playerId);
  const quality = trainingQuality(accuracy);
  const effect = TRAINING_EFFECT[quality];
  const before = card.training?.[attribute] ?? 0;
  const points = Math.min(effect.points, TRAINING_RULES.maxPerAttribute - before);
  if (points <= 0) throw new GameError('TREINO_INDISPONIVEL', `${player.name} já chegou ao máximo de treino neste atributo. Escolha outro!`);
  let next: GameState = {
    ...s,
    training: { day: t.day, trained: [...t.trained, cardId], total: t.total + 1 },
    cards: s.cards.map((c) => (c.id === cardId ? { ...c, training: { ...c.training, [attribute]: before + points } } : c)),
  };
  next = giveCardXp(next, ctx, cardId, effect.xp);
  next = bumpMission(next, 'treinos', 1);
  next = addHistory(next, ctx, { kind: 'treino', text: `${player.name} treinou ${ATTRIBUTE_LABEL[attribute]} e ganhou +${points}`, cardId, playerId: player.id });
  const levelAfter = next.cards.find((c) => c.id === cardId)!.level;
  return { state: evaluateAchievements(next, ctx), result: { cardId, attribute, quality, xp: effect.xp, points, levelBefore: card.level, levelAfter } };
}

// ---------------------------------------------------------------------------
// Estádio
// ---------------------------------------------------------------------------

export function upgradeStadium(s: GameState, requestId: string, ctx: Ctx): GameState {
  const target = nextStadiumLevel(s.stadium.level);
  if (!target) throw new GameError('ESTADIO_MAXIMO');
  if (s.wallet.balance < target.cost) throw new GameError('SALDO_INSUFICIENTE');
  let next = guardRequest(s, requestId);
  next = credit(next, ctx, -target.cost, 'estadio', `Obra no estádio: nível ${target.level}`);
  next = { ...next, stadium: { ...next.stadium, level: target.level, capacity: target.capacity } };
  next = addHistory(next, ctx, { kind: 'estadio', text: `${s.stadium.name} chegou ao nível ${target.level} (${target.title}), com ${target.capacity.toLocaleString('pt-BR')} lugares` });
  return evaluateAchievements(next, ctx);
}

export function renameStadium(s: GameState, name: string, ctx: Ctx): GameState {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length < 3 || clean.length > 30) throw new GameError('VALOR_INVALIDO', 'O nome do estádio precisa ter de 3 a 30 letras.');
  if (clean === s.stadium.name) return s;
  return addHistory({ ...s, stadium: { ...s.stadium, name: clean } }, ctx, { kind: 'estadio', text: `O estádio agora se chama ${clean}` });
}

// ---------------------------------------------------------------------------
// Campeonatos
// ---------------------------------------------------------------------------

export interface ChampionshipUpdate {
  competitionId: CompetitionId;
  /** fase que acabou de ser jogada */
  round: string;
  /** penaltis: empate no mata-mata, falta decidir · segue: tem próximo jogo · fim: acabou para a criança */
  status: 'penaltis' | 'segue' | 'fim';
  position: number | null;
  /** prêmio pago ao terminar */
  reward: Reward | null;
}

function competitionOrThrow(id: string): Competition {
  const c = getCompetition(id);
  if (!c) throw new GameError('CAMPEONATO_INVALIDO', 'Campeonato não encontrado.');
  return c;
}

function setChampionship(s: GameState, ch: Championship): GameState {
  return { ...s, championships: { ...s.championships, [ch.id]: ch } };
}

/** Força de cada adversário para sortear os jogos dos outros times. */
function strengthTable(catalog: Catalog): (team: string) => number {
  const map = new Map(listOpponents(catalog).map((o) => [o.id, o.overall]));
  return (team) => map.get(team) ?? 70;
}

export function startChampionship(s: GameState, id: string, rng: Rng, ctx: Ctx): GameState {
  const c = competitionOrThrow(id);
  const prev = s.championships?.[c.id];
  if (prev && !prev.finished) throw new GameError('CAMPEONATO_INVALIDO', 'Termine a edição atual antes de começar outra.');
  const ch = createChampionship(c, (prev?.edition ?? 0) + 1, iso(ctx), rng);
  return addHistory(setChampionship(s, ch), ctx, { kind: 'campeonato', text: `${s.club.name} entrou na ${ch.edition}ª edição: ${c.name}` });
}

/** Paga o prêmio e registra a taça quando o campeonato termina. */
function afterChampionshipMatch(s: GameState, c: Competition, round: string, ch: Championship, ctx: Ctx): { state: GameState; update: ChampionshipUpdate } {
  let next = setChampionship(s, ch);
  if (!ch.finished) return { state: next, update: { competitionId: c.id, round, status: 'segue', position: null, reward: null } };
  const reward = prizeFor(c, ch.position);
  const label = positionLabel(c, ch.position!);
  if (ch.position === 1) next = { ...next, trophies: [{ competitionId: c.id, edition: ch.edition, at: iso(ctx) }, ...(next.trophies ?? [])] };
  if (reward) next = grantReward(next, ctx, reward, 'campeonato', `${c.name}: ${label}`);
  next = addHistory(next, ctx, { kind: 'campeonato', text: `${ch.position === 1 ? '🏆 ' : ''}${c.name} (${ch.edition}ª edição): ${label}` });
  return { state: evaluateAchievements(next, ctx), update: { competitionId: c.id, round, status: 'fim', position: ch.position, reward } };
}

/** Lança o placar do jogo da criança no campeonato. Empate no mata-mata abre a disputa de pênaltis. */
export function applyChampionshipScore(s: GameState, id: CompetitionId, goalsFor: number, goalsAgainst: number, rng: Rng, ctx: Ctx): { state: GameState; update: ChampionshipUpdate } {
  const c = competitionOrThrow(id);
  const ch = s.championships?.[id];
  const f = ch && myFixture(ch);
  if (!ch || !f || f.hg !== null) throw new GameError('CAMPEONATO_INVALIDO');
  const round = roundName(c, ch.round);
  const updated = recordMyScore(c, ch, goalsFor, goalsAgainst, strengthTable(ctx.catalog), rng);
  if (!awaitingPenalties(c, updated)) return afterChampionshipMatch(s, c, round, updated, ctx);
  const opp = getOpponent(championshipOpponent(ch)!, ctx.catalog)!;
  const p = penaltyOf(s, ctx.now);
  // uma disputa avulsa em aberto é cancelada sem contar como derrota
  const session = newPenaltySession(s, opp, Math.floor(rng.next() * 4294967296), ctx, id);
  return { state: { ...setChampionship(s, updated), penalty: { ...p, pending: session } }, update: { competitionId: id, round, status: 'penaltis', position: null, reward: null } };
}

function settleChampionshipPenalties(s: GameState, id: CompetitionId, mine: number, theirs: number, rng: Rng, ctx: Ctx): { state: GameState; update: ChampionshipUpdate } {
  const c = competitionOrThrow(id);
  const ch = s.championships?.[id];
  if (!ch || !awaitingPenalties(c, ch)) throw new GameError('PENALTI_INVALIDO');
  const round = roundName(c, ch.round);
  const opp = getOpponent(championshipOpponent(ch)!, ctx.catalog)!;
  const next = addHistory(s, ctx, { kind: 'penaltis', text: `${mine > theirs ? 'Venceu' : 'Perdeu para'} ${opp.name} nos pênaltis por ${mine} x ${theirs} (${c.name})` });
  return afterChampionshipMatch(next, c, round, recordMyPenalties(c, ch, mine, theirs, strengthTable(ctx.catalog), rng), ctx);
}

/** Adversário da criança na rodada atual. */
export function championshipOpponent(ch: Championship): string | null {
  const f = myFixture(ch);
  return f ? (f.home === ME ? f.away : f.home) : null;
}
