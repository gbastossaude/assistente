/**
 * Importador CSV do catálogo de jogadores.
 *
 * Formato (cabeçalho obrigatório, separador "," ou ";", UTF-8):
 *   id,nome,nacionalidade,clube,liga,regiao,posicao,idade,velocidade,finalizacao,passe,drible,defesa,fisico,potencial,categoria
 *
 * - overall, raridade e valor fictício são CALCULADOS pelo jogo (não vêm do CSV),
 *   garantindo consistência com as regras de raridade.
 * - Linhas inválidas são rejeitadas com o número da linha e o motivo.
 * - Use somente dados que você tem direito de utilizar (licença da fonte).
 */
import { computeOverall, POSITIONS } from '../positions.ts';
import { rarityFromOverall } from '../rarity.ts';
import { marketValue } from '../economy.ts';
import { hashString } from '../rng.ts';
import { NATIONS } from './demo-catalog.ts';
import type { Attributes, CatalogPlayer, PlayerCategory, Position, Region } from '../types.ts';

export const CSV_HEADER = [
  'id', 'nome', 'nacionalidade', 'clube', 'liga', 'regiao', 'posicao', 'idade',
  'velocidade', 'finalizacao', 'passe', 'drible', 'defesa', 'fisico', 'potencial', 'categoria',
] as const;

export interface CsvImportResult {
  players: CatalogPlayer[];
  errors: { line: number; message: string }[];
}

const REGIONS: Region[] = ['brasil', 'america-do-sul', 'europa', 'outras'];
const CATEGORIES: PlayerCategory[] = ['atual', 'historico'];

/** Divide uma linha CSV respeitando aspas. */
export function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

const KIT_COLORS: [string, string][] = [
  ['#1d4ed8', '#ffffff'], ['#b91c1c', '#ffffff'], ['#15803d', '#fde047'], ['#111827', '#f8fafc'], ['#7c3aed', '#fde68a'],
];

export function parsePlayersCsv(text: string): CsvImportResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errors: CsvImportResult['errors'] = [];
  const players: CatalogPlayer[] = [];
  if (lines.length === 0) return { players, errors: [{ line: 1, message: 'Arquivo vazio.' }] };
  const sep = lines[0]!.includes(';') && !lines[0]!.includes(',') ? ';' : ',';
  const header = splitCsvLine(lines[0]!, sep).map((h) => h.toLowerCase());
  const missing = CSV_HEADER.filter((h) => !header.includes(h));
  if (missing.length) return { players, errors: [{ line: 1, message: `Colunas ausentes: ${missing.join(', ')}` }] };
  const col = (row: string[], name: (typeof CSV_HEADER)[number]) => row[header.indexOf(name)] ?? '';
  const seen = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const lineNo = i + 1;
    const row = splitCsvLine(lines[i]!, sep);
    const fail = (message: string) => errors.push({ line: lineNo, message });
    const id = col(row, 'id');
    const name = col(row, 'nome');
    const nationality = col(row, 'nacionalidade').toUpperCase();
    const position = col(row, 'posicao').toUpperCase() as Position;
    const region = col(row, 'regiao').toLowerCase() as Region;
    const category = (col(row, 'categoria').toLowerCase() || 'atual') as PlayerCategory;
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/i.test(id)) { fail('id inválido (use letras, números e hífen)'); continue; }
    if (seen.has(id)) { fail(`id repetido: ${id}`); continue; }
    if (name.length < 2 || name.length > 60) { fail('nome inválido'); continue; }
    if (!/^[A-Z]{3}$/.test(nationality)) { fail('nacionalidade deve ter 3 letras (ex.: BRA)'); continue; }
    if (!POSITIONS.includes(position)) { fail(`posição inválida: ${position}`); continue; }
    if (!REGIONS.includes(region)) { fail(`região inválida: ${region}`); continue; }
    if (!CATEGORIES.includes(category)) { fail(`categoria inválida: ${category}`); continue; }
    const age = Number(col(row, 'idade'));
    if (!Number.isInteger(age) || age < 15 || age > 45) { fail('idade inválida'); continue; }
    const attrs = {} as Attributes;
    let bad = false;
    for (const k of ['velocidade', 'finalizacao', 'passe', 'drible', 'defesa', 'fisico'] as const) {
      const v = Number(col(row, k));
      if (!Number.isInteger(v) || v < 1 || v > 99) { fail(`${k} deve ser inteiro de 1 a 99`); bad = true; break; }
      attrs[k] = v;
    }
    if (bad) continue;
    const overall = computeOverall(position, attrs);
    const potRaw = Number(col(row, 'potencial'));
    const potential = Number.isInteger(potRaw) && potRaw >= overall && potRaw <= 99 ? potRaw : overall;
    const h = hashString(id);
    seen.add(id);
    players.push({
      id,
      name,
      nationality,
      club: col(row, 'clube') || 'Sem clube',
      league: col(row, 'liga') || 'Importados',
      region,
      position,
      age,
      overall,
      potential,
      attributes: attrs,
      rarity: rarityFromOverall(overall),
      marketValue: marketValue(overall, position, age),
      category,
      source: 'csv',
      look: { skin: h % 6, hair: (h >> 3) % 7, hairColor: (h >> 6) % 5, beard: (h >> 9) % 4 === 0 ? 1 : 0, kit: KIT_COLORS[(h >> 12) % KIT_COLORS.length]! },
    });
  }
  return { players, errors };
}

export function isKnownNation(code: string): boolean {
  return code in NATIONS;
}
