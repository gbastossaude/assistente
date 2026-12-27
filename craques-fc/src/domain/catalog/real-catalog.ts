/**
 * JOGADORES REAIS — só os nomes.
 *
 * - Ilustrações originais do jogo (SVG gerado), sem fotos, escudos ou marcas.
 * - Nenhum clube real é citado: os atuais ficam no grupo "Estrelas do Mundo" e os
 *   aposentados ou veteranos em "Lendas Reais".
 * - Overall e atributos são ESTIMATIVAS do jogo, não dados oficiais nem atualizados.
 *   A idade dos atuais é aproximada (2026 menos o ano de nascimento).
 * - Flamengo: elenco de REFERÊNCIA (temporada 2025/26), só nomes. Elencos mudam a cada janela
 *   de transferências; o jogo avisa que a lista pode estar desatualizada.
 * - Ficam fora do grupo "atual" os veteranos com mais chance de terem parado em 2026
 *   (assim o jogo não afirma que alguém ainda joga sem ter certeza).
 */
import { createRng, type Rng } from '../rng.ts';
import { computeOverall } from '../positions.ts';
import { marketValue } from '../economy.ts';
import { rarityFromOverall } from '../rarity.ts';
import { ATTRIBUTE_KEYS } from '../types.ts';
import type { AvatarLook, CatalogPlayer, PlayerCategory, Position, Region } from '../types.ts';
import { NATIONS, generateAttributes } from './demo-catalog.ts';
import { CLUB_SQUADS } from './club-squads.ts';
import { REAL_LOOKS, neutralLook } from './real-looks.ts';
import { IDOLS, IDOLS_CLUB, WORLD_GROUPS, WORLD_LEGENDS, WORLD_LEGENDS_CLUB } from './world-stars.ts';

/** Ano de referência das idades aproximadas. */
export const REAL_REFERENCE_YEAR = 2026;
export const REAL_STARS_CLUB = 'Estrelas do Mundo';
export const REAL_LEGENDS_CLUB = 'Lendas Reais';
/** Clube real pedido pelo dono do jogo: só o nome, sem escudo, uniforme oficial ou marca. */
export const FLAMENGO_CLUB = 'Flamengo';
const REAL_LEAGUE = 'Jogadores reais (atributos estimados)';
export const BRASILEIRAO_LEAGUE = 'Brasileirão (elenco de referência 2025/26)';
export const LIBERTADORES_LEAGUE = 'Libertadores (elenco de referência 2025/26)';

/** Seleções que não existem no catálogo fictício (separadas para não mudar os jogadores gerados). */
export const EXTRA_NATIONS: Record<string, { name: string; flag: string; region: Region }> = {
  BEL: { name: 'Bélgica', flag: '🇧🇪', region: 'europa' },
  CRO: { name: 'Croácia', flag: '🇭🇷', region: 'europa' },
  NOR: { name: 'Noruega', flag: '🇳🇴', region: 'europa' },
  SWE: { name: 'Suécia', flag: '🇸🇪', region: 'europa' },
  POL: { name: 'Polônia', flag: '🇵🇱', region: 'europa' },
  GEO: { name: 'Geórgia', flag: '🇬🇪', region: 'europa' },
  HUN: { name: 'Hungria', flag: '🇭🇺', region: 'europa' },
  BUL: { name: 'Bulgária', flag: '🇧🇬', region: 'europa' },
  CAN: { name: 'Canadá', flag: '🇨🇦', region: 'outras' },
  CIV: { name: 'Costa do Marfim', flag: '🇨🇮', region: 'outras' },
  CMR: { name: 'Camarões', flag: '🇨🇲', region: 'outras' },
  LBR: { name: 'Libéria', flag: '🇱🇷', region: 'outras' },
  VEN: { name: 'Venezuela', flag: '🇻🇪', region: 'america-do-sul' },
  PER: { name: 'Peru', flag: '🇵🇪', region: 'america-do-sul' },
  DEN: { name: 'Dinamarca', flag: '🇩🇰', region: 'europa' },
  ANG: { name: 'Angola', flag: '🇦🇴', region: 'outras' },
  PAN: { name: 'Panamá', flag: '🇵🇦', region: 'outras' },
  HAI: { name: 'Haiti', flag: '🇭🇹', region: 'outras' },
  SVN: { name: 'Eslovênia', flag: '🇸🇮', region: 'europa' },
  SVK: { name: 'Eslováquia', flag: '🇸🇰', region: 'europa' },
  SUI: { name: 'Suíça', flag: '🇨🇭', region: 'europa' },
  SRB: { name: 'Sérvia', flag: '🇷🇸', region: 'europa' },
  TUR: { name: 'Turquia', flag: '🇹🇷', region: 'europa' },
  UKR: { name: 'Ucrânia', flag: '🇺🇦', region: 'europa' },
  CZE: { name: 'Tchéquia', flag: '🇨🇿', region: 'europa' },
  ROU: { name: 'Romênia', flag: '🇷🇴', region: 'europa' },
  RUS: { name: 'Rússia', flag: '🇷🇺', region: 'europa' },
  IRL: { name: 'Irlanda', flag: '🇮🇪', region: 'europa' },
  NIR: { name: 'Irlanda do Norte', flag: '🇬🇧', region: 'europa' },
  SCO: { name: 'Escócia', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', region: 'europa' },
  WAL: { name: 'País de Gales', flag: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', region: 'europa' },
  CRC: { name: 'Costa Rica', flag: '🇨🇷', region: 'outras' },
  JAM: { name: 'Jamaica', flag: '🇯🇲', region: 'outras' },
  ALG: { name: 'Argélia', flag: '🇩🇿', region: 'outras' },
  MLI: { name: 'Mali', flag: '🇲🇱', region: 'outras' },
  GUI: { name: 'Guiné', flag: '🇬🇳', region: 'outras' },
  COD: { name: 'RD Congo', flag: '🇨🇩', region: 'outras' },
  BFA: { name: 'Burkina Faso', flag: '🇧🇫', region: 'outras' },
  BIH: { name: 'Bósnia', flag: '🇧🇦', region: 'europa' },
  FIN: { name: 'Finlândia', flag: '🇫🇮', region: 'europa' },
  AUT: { name: 'Áustria', flag: '🇦🇹', region: 'europa' },
  TOG: { name: 'Togo', flag: '🇹🇬', region: 'outras' },
  GAB: { name: 'Gabão', flag: '🇬🇦', region: 'outras' },
  RSA: { name: 'África do Sul', flag: '🇿🇦', region: 'outras' },
  IRN: { name: 'Irã', flag: '🇮🇷', region: 'outras' },
  KSA: { name: 'Arábia Saudita', flag: '🇸🇦', region: 'outras' },
  QAT: { name: 'Catar', flag: '🇶🇦', region: 'outras' },
  UZB: { name: 'Uzbequistão', flag: '🇺🇿', region: 'outras' },
  AUS: { name: 'Austrália', flag: '🇦🇺', region: 'outras' },
  NZL: { name: 'Nova Zelândia', flag: '🇳🇿', region: 'outras' },
};

/** Nome e bandeira de qualquer seleção usada no jogo. */
export function nationInfo(code: string): { name: string; flag: string; region: Region } | undefined {
  return NATIONS[code] ?? EXTRA_NATIONS[code];
}

/** [nome, seleção, posição, ano de nascimento, overall estimado] */
type CurrentRow = [string, string, Position, number, number];
/** [nome, seleção, posição, overall estimado] */
type LegendRow = [string, string, Position, number];

const CURRENT: CurrentRow[] = [
  // goleiros
  ['Alisson Becker', 'BRA', 'GOL', 1992, 89],
  ['Thibaut Courtois', 'BEL', 'GOL', 1992, 89],
  ['Gianluigi Donnarumma', 'ITA', 'GOL', 1999, 88],
  ['Mike Maignan', 'FRA', 'GOL', 1995, 87],
  ['Ederson', 'BRA', 'GOL', 1993, 86],
  ['Emiliano Martínez', 'ARG', 'GOL', 1992, 86],
  // zagueiros
  ['Virgil van Dijk', 'NED', 'ZAG', 1991, 88],
  ['William Saliba', 'FRA', 'ZAG', 2001, 87],
  ['Gabriel Magalhães', 'BRA', 'ZAG', 1997, 87],
  ['Rúben Dias', 'POR', 'ZAG', 1997, 87],
  ['Marquinhos', 'BRA', 'ZAG', 1994, 86],
  ['Antonio Rüdiger', 'GER', 'ZAG', 1993, 85],
  ['Éder Militão', 'BRA', 'ZAG', 1998, 85],
  ['Joško Gvardiol', 'CRO', 'ZAG', 2002, 85],
  // laterais
  ['Achraf Hakimi', 'MAR', 'LD', 1998, 87],
  ['Trent Alexander-Arnold', 'ENG', 'LD', 1998, 85],
  ['Jules Koundé', 'FRA', 'LD', 1998, 85],
  ['Nuno Mendes', 'POR', 'LE', 2002, 86],
  ['Theo Hernández', 'FRA', 'LE', 1997, 85],
  ['Alphonso Davies', 'CAN', 'LE', 2000, 84],
  // volantes e meias
  ['Rodri', 'ESP', 'VOL', 1996, 90],
  ['Declan Rice', 'ENG', 'VOL', 1999, 87],
  ['Bruno Guimarães', 'BRA', 'VOL', 1997, 86],
  ['Aurélien Tchouaméni', 'FRA', 'VOL', 2000, 85],
  ['Federico Valverde', 'URU', 'MC', 1998, 88],
  ['Pedri', 'ESP', 'MC', 2002, 88],
  ['Joshua Kimmich', 'GER', 'MC', 1995, 88],
  ['Vitinha', 'POR', 'MC', 2000, 87],
  ['Bernardo Silva', 'POR', 'MC', 1994, 86],
  ['Frenkie de Jong', 'NED', 'MC', 1997, 85],
  ['Jude Bellingham', 'ENG', 'MEI', 2003, 90],
  ['Jamal Musiala', 'GER', 'MEI', 2003, 88],
  ['Florian Wirtz', 'GER', 'MEI', 2003, 88],
  ['Kevin De Bruyne', 'BEL', 'MEI', 1991, 87],
  ['Martin Ødegaard', 'NOR', 'MEI', 1998, 87],
  ['Cole Palmer', 'ENG', 'MEI', 2002, 87],
  ['Bruno Fernandes', 'POR', 'MEI', 1994, 86],
  ['Phil Foden', 'ENG', 'MEI', 2000, 86],
  ['Lucas Paquetá', 'BRA', 'MEI', 1997, 83],
  // pontas
  ['Ousmane Dembélé', 'FRA', 'PD', 1997, 90],
  ['Lamine Yamal', 'ESP', 'PD', 2007, 90],
  ['Mohamed Salah', 'EGY', 'PD', 1992, 89],
  ['Bukayo Saka', 'ENG', 'PD', 2001, 88],
  ['Raphinha', 'BRA', 'PD', 1996, 88],
  ['Rodrygo', 'BRA', 'PD', 2001, 85],
  ['Christian Pulisic', 'USA', 'PD', 1998, 84],
  ['Estêvão', 'BRA', 'PD', 2007, 82],
  ['Takefusa Kubo', 'JPN', 'PD', 2001, 82],
  ['Vinícius Jr.', 'BRA', 'PE', 2000, 91],
  ['Khvicha Kvaratskhelia', 'GEO', 'PE', 2001, 87],
  ['Luis Díaz', 'COL', 'PE', 1997, 86],
  ['Rafael Leão', 'POR', 'PE', 1999, 85],
  ['Son Heung-min', 'KOR', 'PE', 1992, 84],
  ['Gabriel Martinelli', 'BRA', 'PE', 2001, 83],
  ['Kaoru Mitoma', 'JPN', 'PE', 1997, 82],
  // atacantes
  ['Kylian Mbappé', 'FRA', 'ATA', 1998, 92],
  ['Erling Haaland', 'NOR', 'ATA', 2000, 92],
  ['Harry Kane', 'ENG', 'ATA', 1993, 90],
  ['Lautaro Martínez', 'ARG', 'ATA', 1997, 88],
  ['Julián Álvarez', 'ARG', 'ATA', 2000, 87],
  ['Alexander Isak', 'SWE', 'ATA', 1999, 87],
  ['Victor Osimhen', 'NGA', 'ATA', 1998, 86],
  ['Viktor Gyökeres', 'SWE', 'ATA', 1998, 86],
  ['Darwin Núñez', 'URU', 'ATA', 1999, 82],
  ['Endrick', 'BRA', 'ATA', 2006, 80],
];

const LEGENDS: LegendRow[] = [
  // goleiros
  ['Gianluigi Buffon', 'ITA', 'GOL', 92],
  ['Iker Casillas', 'ESP', 'GOL', 90],
  ['Taffarel', 'BRA', 'GOL', 87],
  ['Marcos', 'BRA', 'GOL', 87],
  // defensores
  ['Franz Beckenbauer', 'GER', 'ZAG', 93],
  ['Paolo Maldini', 'ITA', 'ZAG', 93],
  ['Franco Baresi', 'ITA', 'ZAG', 91],
  ['Fabio Cannavaro', 'ITA', 'ZAG', 89],
  ['Sergio Ramos', 'ESP', 'ZAG', 89],
  ['Thiago Silva', 'BRA', 'ZAG', 88],
  ['Carles Puyol', 'ESP', 'ZAG', 88],
  ['Lúcio', 'BRA', 'ZAG', 87],
  ['Cafu', 'BRA', 'LD', 90],
  ['Philipp Lahm', 'GER', 'LD', 89],
  ['Roberto Carlos', 'BRA', 'LE', 90],
  ['Marcelo', 'BRA', 'LE', 87],
  // meio-campo
  ['Sergio Busquets', 'ESP', 'VOL', 88],
  ['Falcão', 'BRA', 'VOL', 88],
  ['Dunga', 'BRA', 'VOL', 86],
  ['Claude Makélélé', 'FRA', 'VOL', 86],
  ['Xavi', 'ESP', 'MC', 91],
  ['Andrés Iniesta', 'ESP', 'MC', 91],
  ['Andrea Pirlo', 'ITA', 'MC', 90],
  ['Luka Modrić', 'CRO', 'MC', 90],
  ['Toni Kroos', 'GER', 'MC', 89],
  ['Steven Gerrard', 'ENG', 'MC', 88],
  ['Frank Lampard', 'ENG', 'MC', 88],
  ['David Beckham', 'ENG', 'MC', 87],
  ['Diego Maradona', 'ARG', 'MEI', 96],
  ['Zinedine Zidane', 'FRA', 'MEI', 94],
  ['Zico', 'BRA', 'MEI', 92],
  ['Michel Platini', 'FRA', 'MEI', 92],
  ['Ronaldinho', 'BRA', 'MEI', 93],
  ['Kaká', 'BRA', 'MEI', 91],
  ['Sócrates', 'BRA', 'MEI', 90],
  ['Rivaldo', 'BRA', 'MEI', 90],
  ['Roberto Baggio', 'ITA', 'MEI', 90],
  ['Francesco Totti', 'ITA', 'MEI', 89],
  ['Rivelino', 'BRA', 'MEI', 89],
  ['Juan Román Riquelme', 'ARG', 'MEI', 88],
  // pontas
  ['Lionel Messi', 'ARG', 'PD', 96],
  ['Garrincha', 'BRA', 'PD', 93],
  ['Jairzinho', 'BRA', 'PD', 89],
  ['Luís Figo', 'POR', 'PD', 89],
  ['Arjen Robben', 'NED', 'PD', 88],
  ['Cristiano Ronaldo', 'POR', 'PE', 95],
  ['Neymar', 'BRA', 'PE', 90],
  ['Franck Ribéry', 'FRA', 'PE', 87],
  // atacantes
  ['Pelé', 'BRA', 'ATA', 97],
  ['Ronaldo Nazário', 'BRA', 'ATA', 95],
  ['Johan Cruyff', 'NED', 'ATA', 94],
  ['Alfredo Di Stéfano', 'ARG', 'ATA', 93],
  ['Ferenc Puskás', 'HUN', 'ATA', 93],
  ['Romário', 'BRA', 'ATA', 92],
  ['Eusébio', 'POR', 'ATA', 92],
  ['Marco van Basten', 'NED', 'ATA', 92],
  ['Gerd Müller', 'GER', 'ATA', 92],
  ['Thierry Henry', 'FRA', 'ATA', 91],
  ['Robert Lewandowski', 'POL', 'ATA', 90],
  ['Gabriel Batistuta', 'ARG', 'ATA', 89],
  ['Zlatan Ibrahimović', 'SWE', 'ATA', 89],
  ['Luis Suárez', 'URU', 'ATA', 89],
  ['Alessandro Del Piero', 'ITA', 'ATA', 89],
  ['Didier Drogba', 'CIV', 'ATA', 88],
  ['George Weah', 'LBR', 'ATA', 88],
  ["Samuel Eto'o", 'CMR', 'ATA', 88],
  ['Hristo Stoichkov', 'BUL', 'ATA', 88],
  ['Raúl', 'ESP', 'ATA', 88],
  ['Wayne Rooney', 'ENG', 'ATA', 88],
  ['Bebeto', 'BRA', 'ATA', 88],
];

/** Elenco de referência do Flamengo (2025/26). Atributos estimados; pode ter mudado. */
const FLAMENGO: CurrentRow[] = [
  ['Agustín Rossi', 'ARG', 'GOL', 1995, 81],
  ['Matheus Cunha', 'BRA', 'GOL', 2001, 74],
  ['Léo Ortiz', 'BRA', 'ZAG', 1996, 81],
  ['Léo Pereira', 'BRA', 'ZAG', 1996, 80],
  ['Danilo', 'BRA', 'ZAG', 1991, 79],
  ['Guillermo Varela', 'URU', 'LD', 1993, 76],
  ['Emerson Royal', 'BRA', 'LD', 1999, 76],
  ['Alex Sandro', 'BRA', 'LE', 1991, 78],
  ['Ayrton Lucas', 'BRA', 'LE', 1997, 77],
  ['Jorginho', 'ITA', 'VOL', 1991, 82],
  ['Erick Pulgar', 'CHI', 'VOL', 1994, 79],
  ['Allan', 'BRA', 'VOL', 1991, 76],
  ['Evertton Araújo', 'BRA', 'VOL', 2003, 74],
  ['Nicolás de la Cruz', 'URU', 'MC', 1997, 80],
  ['Saúl Ñíguez', 'ESP', 'MC', 1994, 79],
  ['Giorgian de Arrascaeta', 'URU', 'MEI', 1994, 85],
  ['Jorge Carrascal', 'COL', 'MEI', 1998, 79],
  ['Gonzalo Plata', 'ECU', 'PD', 2000, 79],
  ['Luiz Araújo', 'BRA', 'PD', 1996, 77],
  ['Michael', 'BRA', 'PD', 1996, 75],
  ['Samuel Lino', 'BRA', 'PE', 1999, 80],
  ['Bruno Henrique', 'BRA', 'PE', 1990, 79],
  ['Everton Cebolinha', 'BRA', 'PE', 1996, 77],
  ['Pedro', 'BRA', 'ATA', 1997, 82],
  ['Wallace Yan', 'BRA', 'ATA', 2005, 72],
];

const FLAMENGO_KIT: [string, string] = ['#b91c1c', '#111111'];
const STARS_KIT: [string, string] = ['#0f172a', '#22d3ee'];
const LEGENDS_KIT: [string, string] = ['#78350f', '#fde68a'];

function slug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function makeLook(rng: Rng, kit: [string, string]): AvatarLook {
  return { skin: rng.int(0, 5), hair: rng.int(0, 6), hairColor: rng.int(0, 4), beard: rng.int(0, 3) === 0 ? rng.int(1, 2) : 0, kit };
}

function build(rng: Rng, a: { id: string; name: string; nationality: string; position: Position; age: number; target: number; category: PlayerCategory; club?: string; kit?: [string, string]; league?: string }): CatalogPlayer {
  const nation = nationInfo(a.nationality);
  if (!nation) throw new Error(`Seleção desconhecida: ${a.nationality}`);
  const attributes = generateAttributes(rng, a.position, a.target);
  // ajuste fino: alguns perfis param a 1 ponto do alvo; mexe um atributo por vez até bater
  for (let i = 0; i < 30 && computeOverall(a.position, attributes) !== a.target; i++) {
    const k = ATTRIBUTE_KEYS[i % ATTRIBUTE_KEYS.length]!;
    const step = computeOverall(a.position, attributes) < a.target ? 1 : -1;
    attributes[k] = Math.min(99, Math.max(20, attributes[k] + step));
  }
  const overall = computeOverall(a.position, attributes);
  const growth = a.category === 'historico' ? 0 : a.age <= 21 ? 4 : a.age <= 24 ? 2 : 0;
  const legend = a.category === 'historico';
  // sorteia sempre (não muda a sequência do RNG) e troca pela aparência definida à mão, se houver
  const random = makeLook(rng, a.kit ?? (legend ? LEGENDS_KIT : STARS_KIT));
  const chosen = REAL_LOOKS.get(a.id);
  return {
    id: a.id,
    name: a.name,
    nationality: a.nationality,
    club: a.club ?? (legend ? REAL_LEGENDS_CLUB : REAL_STARS_CLUB),
    league: a.league ?? REAL_LEAGUE,
    region: nation.region,
    position: a.position,
    age: a.age,
    overall,
    potential: Math.min(99, overall + growth),
    attributes,
    rarity: rarityFromOverall(overall),
    marketValue: marketValue(overall, a.position, a.age),
    category: a.category,
    source: 'real',
    look: chosen ? { ...chosen, kit: random.kit } : neutralLook(random),
  };
}

/** Os mais famosos, em destaque no Mercado. */
export const FAMOUS_IDS = [
  'lenda-real-lionel-messi', 'lenda-real-cristiano-ronaldo', 'lenda-real-neymar', 'lenda-real-luis-suarez', 'lenda-real-pele', 'lenda-real-diego-maradona',
  'real-kylian-mbappe', 'real-erling-haaland', 'real-vinicius-jr', 'real-lamine-yamal', 'real-jude-bellingham', 'real-mohamed-salah',
  'lenda-real-ronaldinho', 'lenda-real-ronaldo-nazario', 'lenda-real-zico', 'lenda-real-kaka', 'lenda-real-romario', 'lenda-real-zinedine-zidane',
  'lenda-real-luka-modric', 'lenda-real-robert-lewandowski', 'lenda-mundo-karim-benzema', 'lenda-real-zlatan-ibrahimovic', 'real-harry-kane', 'real-raphinha',
];

const REAL_SEED = 20261225;

function generate(): CatalogPlayer[] {
  const rng = createRng(REAL_SEED);
  const out: CatalogPlayer[] = [];
  for (const [name, nationality, position, born, target] of CURRENT) {
    out.push(build(rng, { id: `real-${slug(name)}`, name, nationality, position, age: REAL_REFERENCE_YEAR - born, target, category: 'atual' }));
  }
  for (const [name, nationality, position, target] of LEGENDS) {
    // lendas não mostram idade; o valor só entra na conta de preço
    out.push(build(rng, { id: `lenda-real-${slug(name)}`, name, nationality, position, age: 30, target, category: 'historico' }));
  }
  // sempre por último: não muda os jogadores gerados antes
  for (const [name, nationality, position, born, target] of FLAMENGO) {
    out.push(build(rng, { id: `real-fla-${slug(name)}`, name, nationality, position, age: REAL_REFERENCE_YEAR - born, target, category: 'atual', club: FLAMENGO_CLUB, kit: FLAMENGO_KIT, league: BRASILEIRAO_LEAGUE }));
  }
  // demais clubes do Brasileirão e da Libertadores (sempre depois do Flamengo)
  for (const squad of CLUB_SQUADS) {
    const league = squad.competition === 'brasileirao' ? BRASILEIRAO_LEAGUE : LIBERTADORES_LEAGUE;
    for (const [name, nationality, position, born, target] of squad.players) {
      out.push(build(rng, { id: `real-${squad.code}-${slug(name)}`, name, nationality, position, age: REAL_REFERENCE_YEAR - born, target, category: 'atual', club: squad.club, kit: squad.kit, league }));
    }
  }
  // mais craques do mundo e mais lendas (sempre depois dos clubes)
  for (const group of WORLD_GROUPS) {
    for (const [name, nationality, position, born, target] of group.players) {
      out.push(build(rng, { id: `real-mundo-${slug(name)}`, name, nationality, position, age: REAL_REFERENCE_YEAR - born, target, category: 'atual', club: group.club, kit: group.kit }));
    }
  }
  for (const [name, nationality, position, target] of WORLD_LEGENDS) {
    out.push(build(rng, { id: `lenda-mundo-${slug(name)}`, name, nationality, position, age: 30, target, category: 'historico', club: WORLD_LEGENDS_CLUB }));
  }
  for (const [name, nationality, position, target] of IDOLS) {
    out.push(build(rng, { id: `lenda-idolo-${slug(name)}`, name, nationality, position, age: 30, target, category: 'historico', club: IDOLS_CLUB }));
  }
  return out;
}

let cached: CatalogPlayer[] | null = null;

/** Jogadores reais (memoizado). */
export function getRealPlayers(): CatalogPlayer[] {
  if (!cached) cached = generate();
  return cached;
}
