/**
 * Missões diárias, conquistas e coleções do álbum.
 */
import type { Catalog } from './catalog/index.ts';
import { DEMO_CLUBS } from './catalog/demo-catalog.ts';
import { FLAMENGO_CLUB, REAL_LEGENDS_CLUB, REAL_STARS_CLUB } from './catalog/real-catalog.ts';
import { IDOLS_CLUB, WORLD_GROUPS, WORLD_LEGENDS_CLUB } from './catalog/world-stars.ts';
import type { GameState, MissionMetric, PackType } from './types.ts';

export interface Reward {
  coins?: number;
  pack?: PackType;
}

export interface MissionDef {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  reward: Reward;
  icon: string;
}

export const DAILY_MISSIONS: MissionDef[] = [
  { id: 'm-jogar', title: 'Jogue 2 partidas', metric: 'partidas', target: 2, reward: { coins: 300 }, icon: '⚽' },
  { id: 'm-vencer', title: 'Vença 1 partida', metric: 'vitorias', target: 1, reward: { pack: 'bronze' }, icon: '🏆' },
  { id: 'm-gols', title: 'Marque 3 gols', metric: 'gols', target: 3, reward: { coins: 400 }, icon: '🥅' },
  { id: 'm-pacote', title: 'Abra 1 pacote', metric: 'pacotes', target: 1, reward: { coins: 200 }, icon: '🎁' },
  { id: 'm-mercado', title: 'Faça 1 negócio no mercado', metric: 'mercado', target: 1, reward: { coins: 250 }, icon: '🔁' },
  { id: 'm-escalacao', title: 'Salve sua escalação', metric: 'escalacao', target: 1, reward: { coins: 150 }, icon: '📋' },
  { id: 'm-quiz', title: 'Acerte 2 perguntas do Quiz Escolar', metric: 'quiz', target: 2, reward: { coins: 200 }, icon: '🧠' },
  { id: 'm-treino', title: 'Treine 2 jogadores', metric: 'treinos', target: 2, reward: { coins: 200 }, icon: '🏋️' },
];

export function getMission(id: string): MissionDef | undefined {
  return DAILY_MISSIONS.find((m) => m.id === id);
}

/** Dia de referência das missões (fuso de Brasília). */
export function missionDay(date: Date): string {
  const br = new Date(date.getTime() - 3 * 60 * 60 * 1000);
  return br.toISOString().slice(0, 10);
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  reward: Reward;
  check: (s: GameState, ctx: { teamOverall: number }) => boolean;
}

const albumCount = (s: GameState) => Object.keys(s.album).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primeira-vitoria', title: 'Primeira vitória', description: 'Vença sua primeira partida.', icon: '🥇', reward: { pack: 'prata' }, check: (s) => s.stats.wins >= 1 },
  { id: 'dez-vitorias', title: 'Embalado', description: 'Vença 10 partidas.', icon: '🔥', reward: { pack: 'ouro' }, check: (s) => s.stats.wins >= 10 },
  { id: 'artilheiro', title: 'Máquina de gols', description: 'Marque 25 gols.', icon: '🎯', reward: { coins: 2_000 }, check: (s) => s.stats.goalsFor >= 25 },
  { id: 'colecionador-25', title: 'Colecionador', description: 'Tenha 25 figurinhas no álbum.', icon: '📒', reward: { pack: 'prata' }, check: (s) => albumCount(s) >= 25 },
  { id: 'colecionador-100', title: 'Álbum de respeito', description: 'Tenha 100 figurinhas no álbum.', icon: '📚', reward: { pack: 'ouro' }, check: (s) => albumCount(s) >= 100 },
  { id: 'negociante', title: 'Negociante', description: 'Faça 10 negócios no mercado.', icon: '🤝', reward: { coins: 1_500 }, check: (s) => s.stats.bought + s.stats.sold >= 10 },
  { id: 'estudioso', title: 'Craque da escola', description: 'Acerte 20 perguntas do Quiz Escolar.', icon: '🎓', reward: { pack: 'prata' }, check: (s) => (s.quiz?.totalCorrect ?? 0) >= 20 },
  { id: 'time-forte', title: 'Time forte', description: 'Chegue a overall 75 no time titular.', icon: '💪', reward: { pack: 'prata' }, check: (_s, ctx) => ctx.teamOverall >= 75 },
  { id: 'primeira-taca', title: 'É campeão!', description: 'Vença um campeonato.', icon: '🏆', reward: { pack: 'prata' }, check: (s) => (s.trophies?.length ?? 0) >= 1 },
  { id: 'campeao-mundial', title: 'Dono do mundo', description: 'Vença o Mundial dos Craques.', icon: '🌍', reward: { pack: 'ouro' }, check: (s) => !!s.trophies?.some((t) => t.competitionId === 'mundial') },
  { id: 'preparador', title: 'Preparador físico', description: 'Faça 25 treinos.', icon: '🏋️', reward: { coins: 2_000 }, check: (s) => (s.training?.total ?? 0) >= 25 },
  { id: 'grande-arena', title: 'Grande arena', description: 'Leve seu estádio ao nível 5.', icon: '🏟️', reward: { pack: 'ouro' }, check: (s) => s.stadium.level >= 5 },
];

export interface CollectionDef {
  id: string;
  title: string;
  playerIds: string[];
  reward: Reward;
}

/** Coleções: uma por clube fictício + Lendas. */
export function buildCollections(catalog: Catalog): CollectionDef[] {
  const out: CollectionDef[] = [];
  const clubNames = new Set(DEMO_CLUBS.map((c) => c.name));
  const worldGroups = new Set(WORLD_GROUPS.map((g) => g.club));
  const byClub = new Map<string, string[]>();
  for (const p of catalog.collectible) {
    if (p.category !== 'atual') continue;
    const list = byClub.get(p.club) ?? [];
    list.push(p.id);
    byClub.set(p.club, list);
  }
  for (const [club, ids] of byClub) {
    const reward: Reward = club === REAL_STARS_CLUB || worldGroups.has(club) ? { coins: 10_000, pack: 'lendario' } : club === FLAMENGO_CLUB ? { coins: 5_000, pack: 'ouro' } : clubNames.has(club) ? { coins: 2_000, pack: 'prata' } : { coins: 1_000 };
    out.push({ id: `col-${slug(club)}`, title: club, playerIds: ids, reward });
  }
  const historic = catalog.collectible.filter((p) => p.category === 'historico');
  const legends = historic.filter((p) => p.source !== 'real').map((p) => p.id);
  for (const club of [REAL_LEGENDS_CLUB, WORLD_LEGENDS_CLUB, IDOLS_CLUB]) {
    const ids = historic.filter((p) => p.source === 'real' && p.club === club).map((p) => p.id);
    if (ids.length) out.push({ id: `col-${slug(club)}`, title: club, playerIds: ids, reward: { coins: 10_000, pack: 'lendario' } });
  }
  if (legends.length) out.push({ id: 'col-lendas', title: 'Lendas Fictícias', playerIds: legends, reward: { pack: 'lendario' } });
  return out;
}

export function slug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
