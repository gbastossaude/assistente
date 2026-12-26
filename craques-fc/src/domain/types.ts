/**
 * Tipos centrais do CRAQUES FC (TypeScript puro, sem dependências externas).
 */
import type { PenaltyState } from './penalty.ts';

export type Position = 'GOL' | 'ZAG' | 'LD' | 'LE' | 'VOL' | 'MC' | 'MEI' | 'PD' | 'PE' | 'ATA';
export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'ATT';
export type Rarity = 'comum' | 'raro' | 'epico' | 'lendario';
export type PlayerCategory = 'atual' | 'historico' | 'academia';
/**
 * Procedência dos dados: demo (fictício, gerado), real (nome real, atributos estimados pelo
 * jogo), csv (importado), api (fonte licenciada).
 */
export type DataSource = 'demo' | 'real' | 'csv' | 'api';
export type Region = 'brasil' | 'america-do-sul' | 'europa' | 'outras';

export interface Attributes {
  velocidade: number;
  finalizacao: number;
  passe: number;
  drible: number;
  defesa: number;
  fisico: number;
}

export const ATTRIBUTE_KEYS = ['velocidade', 'finalizacao', 'passe', 'drible', 'defesa', 'fisico'] as const;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

/** Aparência da ilustração original da carta (SVG gerado pelo app — sem fotos). */
/** acessório do desenho */
export type AvatarExtra = 'faixa' | 'oculos' | 'capacete' | 'boina' | 'mascara';

export interface AvatarLook {
  skin: number; // índice da paleta de tons de pele
  hair: number; // estilo de cabelo (0–6 sorteados; 7–15 só em real-looks.ts)
  hairColor: number;
  beard: number; // 0 sem · 1 rala · 2 cheia · 3 cavanhaque · 4 bigode
  extra?: AvatarExtra;
  kit: [string, string]; // cores do uniforme (hex)
}

export interface CatalogPlayer {
  id: string;
  name: string;
  /** código de 3 letras da seleção (ex.: BRA, ARG, FRA) */
  nationality: string;
  club: string;
  league: string;
  region: Region;
  position: Position;
  age: number;
  overall: number;
  potential: number;
  attributes: Attributes;
  rarity: Rarity;
  /** valor fictício em moedas do jogo */
  marketValue: number;
  category: PlayerCategory;
  source: DataSource;
  look: AvatarLook;
}

export type CardOrigin = 'inicial' | 'pacote' | 'mercado' | 'recompensa' | 'academia' | 'quiz' | 'nivel';

export interface OwnedCard {
  id: string;
  playerId: string;
  origin: CardOrigin;
  acquiredAt: string;
  level: number;
  xp: number;
  /** preço pago (0 quando veio de pacote/recompensa) */
  pricePaid: number;
  /** pontos ganhos no centro de treinamento, por atributo */
  training?: Partial<Attributes>;
}

export interface Lineup {
  formationId: string;
  /** 11 posições da formação, na ordem dos slots (null = vazio) */
  starters: (string | null)[];
  bench: string[];
  captainId: string | null;
  penaltyTakerId: string | null;
  freeKickTakerId: string | null;
  cornerTakerId: string | null;
}

export type LedgerKind =
  | 'inicial'
  | 'compra'
  | 'venda'
  | 'partida'
  | 'missao'
  | 'conquista'
  | 'repetida'
  | 'colecao'
  | 'penaltis'
  | 'estadio'
  | 'campeonato';

/** Lançamento imutável do livro-razão de moedas. */
export interface LedgerEntry {
  id: string;
  seq: number;
  at: string;
  amount: number; // positivo = crédito, negativo = débito
  balanceAfter: number;
  kind: LedgerKind;
  description: string;
  ref: string | null;
  /** encadeamento (modo local): hash do lançamento anterior + este */
  prevHash: string;
  hash: string;
}

export interface AlbumEntry {
  firstAt: string;
  total: number; // quantas figurinhas desse jogador já saíram
  duplicates: number; // repetidas disponíveis para troca
}

export type PackType = 'bronze' | 'prata' | 'ouro' | 'lendario';

export interface PackItem {
  id: string;
  type: PackType;
  origin: string; // de onde veio (missão, vitória, conquista...)
  earnedAt: string;
}

export interface OpenedPack {
  id: string;
  type: PackType;
  openedAt: string;
  /** lucky: a carta veio um nível acima do pacote */
  players: { playerId: string; isNew: boolean; lucky?: boolean }[];
}

export type MissionMetric =
  | 'partidas'
  | 'vitorias'
  | 'gols'
  | 'pacotes'
  | 'mercado'
  | 'escalacao'
  | 'quiz'
  | 'treinos';

export interface MissionProgress {
  missionId: string;
  progress: number;
  claimed: boolean;
}

export interface AchievementState {
  unlockedAt: string;
  claimed: boolean;
}

export type Strategy = 'equilibrado' | 'ataque' | 'defesa' | 'pressao';
export type MatchMode = 'auto' | 'interativo';
export type MatchOutcome = 'vitoria' | 'empate' | 'derrota';

/** Figurinha ganha (quiz, subida de nível...). `duplicate`: foi para as repetidas do álbum. */
export interface CardPrize {
  playerId: string;
  isNew: boolean;
  duplicate: boolean;
}

/** O clube subiu para `level` e ganhou uma figurinha. */
export interface LevelUp extends CardPrize {
  level: number;
}

export interface MatchRecord {
  id: string;
  playedAt: string;
  mode: MatchMode;
  opponentId: string;
  opponentName: string;
  goalsFor: number;
  goalsAgainst: number;
  outcome: MatchOutcome;
  coins: number;
  mvpName: string;
  /** nome do campeonato (ausente em amistosos) */
  competition?: string;
  validated: boolean; // true quando o resultado foi revalidado no servidor
}

export type HistoryKind = 'clube' | 'compra' | 'venda' | 'pacote' | 'partida' | 'missao' | 'conquista' | 'evolucao' | 'colecao' | 'quiz' | 'penaltis' | 'treino' | 'estadio' | 'campeonato';

export interface HistoryEvent {
  id: string;
  at: string;
  kind: HistoryKind;
  text: string;
  cardId?: string;
  playerId?: string;
}

export interface ClubIdentity {
  name: string;
  shortName: string;
  primary: string;
  secondary: string;
  crest: 'escudo' | 'circulo' | 'diamante';
  symbol: 'estrela' | 'raio' | 'coroa' | 'bola' | 'leao' | 'aguia';
}

export interface ClubStats {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  packsOpened: number;
  bought: number;
  sold: number;
}

export interface GameState {
  schemaVersion: 1;
  profile: { nickname: string; createdAt: string };
  club: ClubIdentity & { level: number; xp: number; foundedAt: string };
  stadium: { name: string; capacity: number; level: number };
  cards: OwnedCard[];
  lineup: Lineup;
  wallet: { balance: number; ledger: LedgerEntry[] };
  album: Record<string, AlbumEntry>;
  packs: PackItem[];
  packHistory: OpenedPack[];
  missionsDay: string;
  missions: MissionProgress[];
  achievements: Record<string, AchievementState>;
  collectionsClaimed: string[];
  matches: MatchRecord[];
  history: HistoryEvent[];
  stats: ClubStats;
  processedRequests: string[];
  /** Quiz Escolar (opcional para compatibilidade com saves antigos) */
  quiz?: QuizState;
  /** Disputa de pênaltis (opcional para compatibilidade com saves antigos) */
  penalty?: PenaltyState;
  /** Treinos do dia (opcional para compatibilidade com saves antigos) */
  training?: TrainingState;
  /** Última edição de cada campeonato (opcional para compatibilidade com saves antigos) */
  championships?: Partial<Record<CompetitionId, Championship>>;
  /** Taças conquistadas, da mais recente para a mais antiga */
  trophies?: Trophy[];
}

export interface TrainingState {
  /** dia de referência (fuso de Brasília) */
  day: string;
  /** cartas que já treinaram hoje */
  trained: string[];
  /** treinos feitos desde o início */
  total: number;
}

export type CompetitionId = 'bairro' | 'liga' | 'americas' | 'estrelas' | 'mundial';

export interface ChampFixture {
  round: number;
  /** id do adversário ou 'eu' */
  home: string;
  away: string;
  /** gols (null = ainda não jogado) */
  hg: number | null;
  ag: number | null;
  /** placar dos pênaltis [casa, fora], quando houve */
  pens?: [number, number];
}

export interface Championship {
  id: CompetitionId;
  edition: number;
  startedAt: string;
  round: number;
  fixtures: ChampFixture[];
  finished: boolean;
  /** colocação final da criança (no mata-mata: 2 = vice, 3 = semifinal, 5 = quartas, 9 = oitavas) */
  position: number | null;
  champion: string | null;
}

export interface Trophy {
  competitionId: CompetitionId;
  edition: number;
  at: string;
}

export type QuizLevelKey = 'facil' | 'medio' | 'dificil' | 'desafio';

export interface QuizLevelDay {
  attempts: number;
  correct: number;
  prizes: number;
}

export interface QuizRound {
  level: QuizLevelKey;
  /** matéria escolhida (null = misturado) */
  subject: 'portugues' | 'matematica' | 'ciencias' | null;
  /** acertou (true) ou errou (false), na ordem das perguntas respondidas */
  results: boolean[];
}

export interface QuizState {
  /** dia de referência (fuso de Brasília) dos contadores diários */
  day: string;
  levels: Record<QuizLevelKey, QuizLevelDay>;
  /** pergunta em aberto (já conta como tentativa) — no modo local guarda o id da pergunta */
  pending: { attemptId: string; questionId: string; askedAt: string } | null;
  /** rodada em andamento; sair no meio não perde: dá para continuar (ausente em saves antigos) */
  round?: QuizRound | null;
  /** perguntas recentes (evita repetição) */
  recent: string[];
  totalAnswered: number;
  totalCorrect: number;
}
