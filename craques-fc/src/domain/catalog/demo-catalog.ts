/**
 * CATÁLOGO DE DEMONSTRAÇÃO — 100% FICTÍCIO.
 *
 * Nenhum jogador, clube ou liga deste arquivo existe. Os nomes são combinações
 * aleatórias e os números são gerados de forma determinística (mesmo resultado
 * em qualquer aparelho). Todos os registros saem com source = 'demo' e o app mostra o
 * selo "DEMO" nas cartas.
 *
 * Os jogadores reais (só os nomes, atributos estimados) ficam em real-catalog.ts.
 * ATENÇÃO: não mude NATIONS nem a ordem de geração; isso muda os jogadores já salvos.
 */
import { createRng, clamp, type Rng } from '../rng.ts';
import { computeOverall } from '../positions.ts';
import { marketValue } from '../economy.ts';
import { RARITY_RANGES, rarityFromOverall } from '../rarity.ts';
import { ATTRIBUTE_KEYS } from '../types.ts';
import type { Attributes, AvatarLook, CatalogPlayer, PlayerCategory, Position, Rarity, Region } from '../types.ts';

type NamePool = { first: string[]; last: string[] };

const POOLS: Record<string, NamePool> = {
  pt: {
    first: ['Lucas', 'Gabriel', 'Rafael', 'Pedro', 'Mateus', 'Thiago', 'Bruno', 'Felipe', 'Gustavo', 'Diego', 'Caio', 'Rodrigo', 'Igor', 'Davi', 'Enzo', 'Heitor', 'Arthur', 'Leandro', 'Renan', 'Murilo', 'Otávio', 'Wesley', 'Kauã', 'Breno', 'Samuel', 'Yago', 'Jonas', 'Cauê'],
    last: ['Andrade', 'Barbosa', 'Cardoso', 'Duarte', 'Esteves', 'Fonseca', 'Guimarães', 'Holanda', 'Junqueira', 'Lacerda', 'Macedo', 'Nogueira', 'Paixão', 'Queiroz', 'Rezende', 'Siqueira', 'Toledo', 'Valença', 'Xavier', 'Bittencourt', 'Amaral', 'Brandão', 'Teixeira', 'Moura', 'Sampaio', 'Vasconcelos'],
  },
  es: {
    first: ['Mateo', 'Santiago', 'Joaquín', 'Tomás', 'Facundo', 'Nicolás', 'Agustín', 'Martín', 'Ignacio', 'Emiliano', 'Bautista', 'Franco', 'Valentín', 'Gonzalo', 'Rodrigo', 'Sebastián', 'Andrés', 'Felipe'],
    last: ['Aguirre', 'Benítez', 'Cáceres', 'Domínguez', 'Echeverría', 'Ferreyra', 'Gaitán', 'Ibarra', 'Lozano', 'Medina', 'Navarro', 'Olmedo', 'Quiroga', 'Rivas', 'Sosa', 'Urquiza', 'Villalba', 'Zárate', 'Bustos', 'Cabral', 'Montiel', 'Peralta'],
  },
  fr: {
    first: ['Hugo', 'Théo', 'Mathis', 'Nathan', 'Maxime', 'Antoine', 'Julien', 'Bastien', 'Rayan', 'Clément', 'Romain', 'Yanis', 'Louis', 'Adrien'],
    last: ['Moreau', 'Lefèvre', 'Girard', 'Bonnet', 'Dupont', 'Lambert', 'Fontaine', 'Rousseau', 'Chevalier', 'Garnier', 'Perrin', 'Marchand', 'Duval', 'Leclerc'],
  },
  de: {
    first: ['Lukas', 'Jonas', 'Felix', 'Leon', 'Niklas', 'Moritz', 'Tim', 'Jan', 'Paul', 'Elias', 'Finn', 'Luca', 'Malte', 'Henrik'],
    last: ['Becker', 'Hoffmann', 'Schäfer', 'Koch', 'Richter', 'Wolf', 'Neumann', 'Schwarz', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Vogel', 'Brandt'],
  },
  en: {
    first: ['Jack', 'Harry', 'Oliver', 'Charlie', 'George', 'Alfie', 'Mason', 'Reece', 'Callum', 'Ethan', 'Owen', 'Noah', 'Tyler', 'Logan'],
    last: ['Hughes', 'Turner', 'Collins', 'Bennett', 'Fletcher', 'Hayes', 'Carter', 'Morgan', 'Brooks', 'Lawson', 'Price', 'Holloway', 'Whitfield', 'Ashby'],
  },
  it: {
    first: ['Lorenzo', 'Matteo', 'Alessandro', 'Davide', 'Riccardo', 'Federico', 'Andrea', 'Simone', 'Marco', 'Nicolò', 'Tommaso', 'Gabriele'],
    last: ['Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Gallo', 'Conti', 'De Luca', 'Fontana', 'Moretti', 'Barbieri', 'Rinaldi'],
  },
  nl: {
    first: ['Daan', 'Sem', 'Milan', 'Levi', 'Luuk', 'Thijs', 'Bram', 'Joep', 'Ruben', 'Stijn'],
    last: ['Visser', 'Bakker', 'Smit', 'Meijer', 'Mulder', 'Bos', 'Vos', 'Hendriks', 'Dekker', 'Brouwer'],
  },
  ja: {
    first: ['Haruto', 'Sota', 'Yuto', 'Riku', 'Takumi', 'Kaito', 'Ren', 'Daiki', 'Hayato', 'Kenta'],
    last: ['Sato', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Matsuda', 'Okada'],
  },
  ko: {
    first: ['Min-jun', 'Seo-jun', 'Ji-ho', 'Do-yun', 'Ha-jun', 'Joon-woo', 'Si-woo', 'Eun-ho'],
    last: ['Kim', 'Lee', 'Park', 'Choi', 'Jung', 'Kang', 'Yoon', 'Han'],
  },
  af: {
    first: ['Kwame', 'Kofi', 'Chidi', 'Emeka', 'Ibrahima', 'Moussa', 'Abdou', 'Yaw', 'Tunde', 'Femi', 'Lamine', 'Seydou', 'Kelechi', 'Bakary'],
    last: ['Mensah', 'Okafor', 'Diallo', 'Ndiaye', 'Traoré', 'Boateng', 'Adeyemi', 'Owusu', 'Sarr', 'Camara', 'Nwosu', 'Keïta', 'Asante', 'Coulibaly'],
  },
  ar: {
    first: ['Youssef', 'Hamza', 'Omar', 'Karim', 'Amine', 'Mehdi', 'Adam', 'Ziyad', 'Nabil', 'Tarek'],
    last: ['El Amrani', 'Benali', 'Haddad', 'Mansour', 'Saleh', 'Aziz', 'Farouk', 'Naciri', 'Bensaid', 'Idrissi'],
  },
};

/** Seleções (países reais são apenas a nacionalidade do personagem fictício). */
export const NATIONS: Record<string, { name: string; flag: string; pool: keyof typeof POOLS; region: Region }> = {
  BRA: { name: 'Brasil', flag: '🇧🇷', pool: 'pt', region: 'brasil' },
  ARG: { name: 'Argentina', flag: '🇦🇷', pool: 'es', region: 'america-do-sul' },
  URU: { name: 'Uruguai', flag: '🇺🇾', pool: 'es', region: 'america-do-sul' },
  COL: { name: 'Colômbia', flag: '🇨🇴', pool: 'es', region: 'america-do-sul' },
  CHI: { name: 'Chile', flag: '🇨🇱', pool: 'es', region: 'america-do-sul' },
  PAR: { name: 'Paraguai', flag: '🇵🇾', pool: 'es', region: 'america-do-sul' },
  ECU: { name: 'Equador', flag: '🇪🇨', pool: 'es', region: 'america-do-sul' },
  ESP: { name: 'Espanha', flag: '🇪🇸', pool: 'es', region: 'europa' },
  POR: { name: 'Portugal', flag: '🇵🇹', pool: 'pt', region: 'europa' },
  FRA: { name: 'França', flag: '🇫🇷', pool: 'fr', region: 'europa' },
  GER: { name: 'Alemanha', flag: '🇩🇪', pool: 'de', region: 'europa' },
  ENG: { name: 'Inglaterra', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', pool: 'en', region: 'europa' },
  ITA: { name: 'Itália', flag: '🇮🇹', pool: 'it', region: 'europa' },
  NED: { name: 'Holanda', flag: '🇳🇱', pool: 'nl', region: 'europa' },
  JPN: { name: 'Japão', flag: '🇯🇵', pool: 'ja', region: 'outras' },
  KOR: { name: 'Coreia do Sul', flag: '🇰🇷', pool: 'ko', region: 'outras' },
  USA: { name: 'Estados Unidos', flag: '🇺🇸', pool: 'en', region: 'outras' },
  MEX: { name: 'México', flag: '🇲🇽', pool: 'es', region: 'outras' },
  NGA: { name: 'Nigéria', flag: '🇳🇬', pool: 'af', region: 'outras' },
  SEN: { name: 'Senegal', flag: '🇸🇳', pool: 'af', region: 'outras' },
  GHA: { name: 'Gana', flag: '🇬🇭', pool: 'af', region: 'outras' },
  MAR: { name: 'Marrocos', flag: '🇲🇦', pool: 'ar', region: 'outras' },
  EGY: { name: 'Egito', flag: '🇪🇬', pool: 'ar', region: 'outras' },
};

export interface DemoClub {
  id: string;
  name: string;
  league: string;
  country: string; // código da nação "da casa"
  region: Region;
  tier: 0 | 1 | 2 | 3 | 4; // 0 = elite · 4 = várzea (amistosos fáceis)
  kit: [string, string];
}

export const DEMO_LEAGUES: Record<Region, string> = {
  brasil: 'Liga Brasil (demo)',
  'america-do-sul': 'Liga Sul-Americana (demo)',
  europa: 'Liga Europeia (demo)',
  outras: 'Liga Mundial (demo)',
};

const club = (id: string, name: string, country: string, region: Region, tier: DemoClub['tier'], kit: [string, string]): DemoClub => ({
  id,
  name,
  country,
  region,
  tier,
  kit,
  league: DEMO_LEAGUES[region],
});

/** Clubes fictícios (nomes inventados; sem escudos ou marcas reais). */
export const DEMO_CLUBS: DemoClub[] = [
  club('tubaroes', 'Tubarões do Litoral', 'BRA', 'brasil', 0, ['#0b5ed7', '#ffffff']),
  club('aguia-dourada', 'Águia Dourada EC', 'BRA', 'brasil', 1, ['#d4a017', '#111827']),
  club('serra-azul', 'Serra Azul FC', 'BRA', 'brasil', 1, ['#1e3a8a', '#93c5fd']),
  club('uniao-cerrado', 'União Cerrado', 'BRA', 'brasil', 2, ['#b45309', '#fde68a']),
  club('ventania', 'Atlético Ventania', 'BRA', 'brasil', 2, ['#e5e7eb', '#111827']),
  club('estrela-norte', 'Estrela do Norte', 'BRA', 'brasil', 3, ['#dc2626', '#ffffff']),
  club('pantanal', 'Real Pantanal', 'BRA', 'brasil', 3, ['#15803d', '#facc15']),
  club('mare-alta', 'Sport Maré Alta', 'BRA', 'brasil', 3, ['#0891b2', '#f8fafc']),
  club('condor-plata', 'Cóndor de Plata', 'ARG', 'america-do-sul', 0, ['#7dd3fc', '#ffffff']),
  club('pampa-unido', 'Club Pampa Unido', 'ARG', 'america-do-sul', 1, ['#1d4ed8', '#fbbf24']),
  club('cordillera', 'Deportivo Cordillera', 'CHI', 'america-do-sul', 2, ['#b91c1c', '#1e3a8a']),
  club('celeste-rio', 'Celeste del Río', 'URU', 'america-do-sul', 1, ['#38bdf8', '#0f172a']),
  club('altiplano', 'Atlético Altiplano', 'COL', 'america-do-sul', 3, ['#facc15', '#1d4ed8']),
  club('guarani-sol', 'Sol de Asunción', 'PAR', 'america-do-sul', 3, ['#f97316', '#ffffff']),
  club('real-montanha', 'Real Montanha CF', 'ESP', 'europa', 0, ['#f8fafc', '#a16207']),
  club('lumiere', 'Lumière FC', 'FRA', 'europa', 0, ['#1e40af', '#ef4444']),
  club('nordwind', 'Nordwind SV', 'GER', 'europa', 1, ['#111827', '#facc15']),
  club('thames-rovers', 'Thames Rovers', 'ENG', 'europa', 1, ['#7f1d1d', '#60a5fa']),
  club('vesuvio', 'Vesuvio Calcio', 'ITA', 'europa', 1, ['#4c1d95', '#f8fafc']),
  club('porto-farol', 'Porto Farol SC', 'POR', 'europa', 2, ['#047857', '#ffffff']),
  club('polder', 'Polder United', 'NED', 'europa', 2, ['#ea580c', '#ffffff']),
  club('highland', 'Highland Athletic', 'ENG', 'europa', 3, ['#166534', '#f8fafc']),
  club('sakura', 'Sakura Kickers', 'JPN', 'outras', 2, ['#f472b6', '#1f2937']),
  club('savana', 'Savana Stars', 'NGA', 'outras', 2, ['#16a34a', '#ffffff']),
  club('pacific', 'Pacific Waves', 'USA', 'outras', 1, ['#0ea5e9', '#1e293b']),
  club('azteca-sol', 'Halcones del Sol', 'MEX', 'outras', 2, ['#065f46', '#fca5a5']),
  club('medina', 'Medina Athletic', 'MAR', 'outras', 3, ['#b91c1c', '#16a34a']),
  club('han-river', 'Han River FC', 'KOR', 'outras', 3, ['#1d4ed8', '#f43f5e']),
  club('vila-feliz', 'EC Vila Feliz', 'BRA', 'brasil', 4, ['#22c55e', '#ffffff']),
  club('amigos-bola', 'Amigos da Bola FC', 'BRA', 'brasil', 4, ['#f59e0b', '#1f2937']),
  club('pe-de-moleque', 'Pé de Moleque AC', 'BRA', 'brasil', 4, ['#a855f7', '#fef3c7']),
  club('bairro-alto', 'Bairro Alto United', 'POR', 'europa', 4, ['#64748b', '#f8fafc']),
];

const TIER_RARITY: Record<DemoClub['tier'], Record<Rarity, number>> = {
  0: { comum: 0, raro: 0.3, epico: 0.45, lendario: 0.25 },
  1: { comum: 0.15, raro: 0.45, epico: 0.3, lendario: 0.1 },
  2: { comum: 0.45, raro: 0.45, epico: 0.1, lendario: 0 },
  3: { comum: 0.8, raro: 0.2, epico: 0, lendario: 0 },
  4: { comum: 1, raro: 0, epico: 0, lendario: 0 },
};

/** Perfil de atributos por posição (deslocamento em relação ao overall). */
const PROFILE: Record<Position, Attributes> = {
  GOL: { velocidade: -18, finalizacao: -45, passe: -8, drible: -25, defesa: 6, fisico: 2 },
  ZAG: { velocidade: -8, finalizacao: -28, passe: -10, drible: -18, defesa: 6, fisico: 4 },
  LD: { velocidade: 4, finalizacao: -20, passe: -2, drible: -6, defesa: 0, fisico: -4 },
  LE: { velocidade: 4, finalizacao: -20, passe: -2, drible: -6, defesa: 0, fisico: -4 },
  VOL: { velocidade: -6, finalizacao: -14, passe: 2, drible: -8, defesa: 3, fisico: 2 },
  MC: { velocidade: -4, finalizacao: -6, passe: 4, drible: 1, defesa: -8, fisico: -4 },
  MEI: { velocidade: -2, finalizacao: 0, passe: 3, drible: 3, defesa: -28, fisico: -10 },
  PD: { velocidade: 4, finalizacao: -2, passe: -4, drible: 3, defesa: -32, fisico: -10 },
  PE: { velocidade: 4, finalizacao: -2, passe: -4, drible: 3, defesa: -32, fisico: -10 },
  ATA: { velocidade: 0, finalizacao: 4, passe: -10, drible: -2, defesa: -35, fisico: 0 },
};

const CLUB_POSITIONS: Position[] = ['GOL', 'ZAG', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA', 'ATA'];

/** Gera atributos coerentes com a posição cujo overall calculado fica em `target`. */
export function generateAttributes(rng: Rng, position: Position, target: number): Attributes {
  const prof = PROFILE[position];
  const attrs = {} as Attributes;
  for (const k of ATTRIBUTE_KEYS) attrs[k] = clamp(Math.round(target + prof[k] + rng.int(-4, 4)), 20, 99);
  for (let i = 0; i < 6; i++) {
    const delta = target - computeOverall(position, attrs);
    if (delta === 0) break;
    for (const k of ATTRIBUTE_KEYS) attrs[k] = clamp(attrs[k] + delta, 20, 99);
  }
  return attrs;
}

function makeLook(rng: Rng, kit: [string, string]): AvatarLook {
  return { skin: rng.int(0, 5), hair: rng.int(0, 6), hairColor: rng.int(0, 4), beard: rng.int(0, 3) === 0 ? rng.int(1, 2) : 0, kit };
}

function uniqueName(rng: Rng, pool: NamePool, used: Set<string>): string {
  for (let i = 0; i < 50; i++) {
    const n = `${rng.pick(pool.first)} ${rng.pick(pool.last)}`;
    if (!used.has(n)) {
      used.add(n);
      return n;
    }
  }
  const n = `${rng.pick(pool.first)} ${rng.pick(pool.last)} ${used.size}`;
  used.add(n);
  return n;
}

function buildPlayer(
  rng: Rng,
  args: { id: string; name: string; nationality: string; club: string; league: string; region: Region; position: Position; age: number; target: number; category: PlayerCategory; kit: [string, string] },
): CatalogPlayer {
  const attributes = generateAttributes(rng, args.position, args.target);
  const overall = computeOverall(args.position, attributes);
  const growth = args.category === 'historico' ? 0 : args.age <= 21 ? rng.int(6, 14) : args.age <= 25 ? rng.int(2, 7) : args.age <= 29 ? rng.int(0, 3) : 0;
  return {
    id: args.id,
    name: args.name,
    nationality: args.nationality,
    club: args.club,
    league: args.league,
    region: args.region,
    position: args.position,
    age: args.age,
    overall,
    potential: Math.min(99, overall + growth),
    attributes,
    rarity: rarityFromOverall(overall),
    marketValue: marketValue(overall, args.position, args.age),
    category: args.category,
    source: 'demo',
    look: makeLook(rng, args.kit),
  };
}

function pickRarity(rng: Rng, tier: DemoClub['tier']): Rarity {
  const probs = TIER_RARITY[tier];
  return rng.weighted(['comum', 'raro', 'epico', 'lendario'] as Rarity[], (r) => probs[r]);
}

const DEMO_SEED = 20261224;

function generateCatalog(): CatalogPlayer[] {
  const rng = createRng(DEMO_SEED);
  const used = new Set<string>();
  const out: CatalogPlayer[] = [];
  let n = 1;

  // Jogadores "atuais" (fictícios) dos clubes de demonstração
  for (const c of DEMO_CLUBS) {
    for (const position of CLUB_POSITIONS) {
      // 75% da nacionalidade do clube; o resto de outra seleção
      const nationality = rng.next() < 0.75 ? c.country : rng.pick(Object.keys(NATIONS));
      const nation = NATIONS[nationality]!;
      const rarity = pickRarity(rng, c.tier);
      const range = RARITY_RANGES[rarity];
      const target = c.tier === 4 ? rng.int(65, 69) : rng.int(range.min, range.max);
      out.push(
        buildPlayer(rng, {
          id: `demo-${String(n++).padStart(4, '0')}`,
          name: uniqueName(rng, POOLS[nation.pool]!, used),
          nationality,
          club: c.name,
          league: c.league,
          region: c.region,
          position,
          age: rng.int(18, 34),
          target,
          category: 'atual',
          kit: c.kit,
        }),
      );
    }
  }

  // Lendas (categoria histórica, fictícias)
  const legendPositions: Position[] = ['GOL', 'ZAG', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'MEI', 'PD', 'PE', 'ATA', 'ATA', 'ATA', 'GOL', 'ZAG', 'MC', 'MEI', 'PD', 'ATA'];
  legendPositions.forEach((position, i) => {
    const nationality = rng.pick(['BRA', 'BRA', 'ARG', 'URU', 'ITA', 'GER', 'FRA', 'ESP', 'NED', 'ENG', 'POR', 'NGA', 'JPN']);
    const nation = NATIONS[nationality]!;
    out.push(
      buildPlayer(rng, {
        id: `lenda-${String(i + 1).padStart(2, '0')}`,
        name: uniqueName(rng, POOLS[nation.pool]!, used),
        nationality,
        club: 'Lendas do Futebol (demo)',
        league: 'Galeria das Lendas (demo)',
        region: nation.region,
        position,
        age: rng.int(27, 33),
        target: rng.int(88, 97),
        category: 'historico',
        kit: ['#78350f', '#fde68a'],
      }),
    );
  });

  // Academia CRAQUES FC — elenco inicial (overall ~65)
  const academy: Position[] = ['GOL', 'GOL', 'ZAG', 'ZAG', 'ZAG', 'LD', 'LE', 'VOL', 'VOL', 'MC', 'MC', 'MEI', 'MEI', 'PD', 'PE', 'ATA', 'ATA', 'PD'];
  const targets = [66, 62, 66, 65, 63, 65, 64, 66, 63, 67, 64, 66, 63, 65, 66, 68, 64, 62];
  academy.forEach((position, i) => {
    const nationality = i % 6 === 5 ? rng.pick(['POR', 'ARG', 'URU', 'COL']) : 'BRA';
    out.push(
      buildPlayer(rng, {
        id: `acad-${String(i + 1).padStart(2, '0')}`,
        name: uniqueName(rng, POOLS[NATIONS[nationality]!.pool]!, used),
        nationality,
        club: 'CRAQUES FC',
        league: 'Academia CRAQUES FC',
        region: NATIONS[nationality]!.region,
        position,
        age: rng.int(17, 24),
        target: targets[i]!,
        category: 'academia',
        kit: ['#0a1530', '#d4af37'],
      }),
    );
  });

  return out;
}

let cached: CatalogPlayer[] | null = null;

/** Catálogo demo completo (memoizado). */
export function getDemoCatalog(): CatalogPlayer[] {
  if (!cached) cached = generateCatalog();
  return cached;
}

export const STARTER_PLAYER_IDS = Array.from({ length: 18 }, (_, i) => `acad-${String(i + 1).padStart(2, '0')}`);
