/**
 * Estádio: cada nível aumenta a capacidade, a bilheteria e a força da torcida.
 * Só vale nos jogos em casa (amistosos e partidas de campeonato com mando).
 */
export interface StadiumLevel {
  level: number;
  title: string;
  capacity: number;
  /** custo em moedas para CHEGAR a este nível */
  cost: number;
  /** moedas de bilheteria por jogo em casa */
  gate: number;
  /** multiplicador da força do time em casa (1 = sem bônus) */
  boost: number;
}

const lvl = (level: number, title: string, capacity: number, cost: number): StadiumLevel => ({
  level,
  title,
  capacity,
  cost,
  gate: (level - 1) * 150,
  boost: 1 + (level - 1) * 0.005,
});

export const STADIUM_LEVELS: StadiumLevel[] = [
  lvl(1, 'Campinho do bairro', 5_000, 0),
  lvl(2, 'Estádio pequeno', 10_000, 10_000),
  lvl(3, 'Estádio da cidade', 18_000, 25_000),
  lvl(4, 'Arena moderna', 28_000, 50_000),
  lvl(5, 'Grande arena', 40_000, 100_000),
  lvl(6, 'Caldeirão', 55_000, 200_000),
  lvl(7, 'Templo do futebol', 70_000, 350_000),
  lvl(8, 'Estádio dos sonhos', 90_000, 600_000),
];

export function stadiumLevel(level: number): StadiumLevel {
  return STADIUM_LEVELS[Math.min(Math.max(1, Math.trunc(level) || 1), STADIUM_LEVELS.length) - 1]!;
}

export function nextStadiumLevel(level: number): StadiumLevel | null {
  return STADIUM_LEVELS[stadiumLevel(level).level] ?? null;
}
