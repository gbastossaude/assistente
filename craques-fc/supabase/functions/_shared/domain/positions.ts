import type { Attributes, Position, PositionGroup } from './types.ts';

export const POSITIONS: Position[] = ['GOL', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA'];

export const POSITION_LABEL: Record<Position, string> = {
  GOL: 'Goleiro',
  ZAG: 'Zagueiro',
  LD: 'Lateral-direito',
  LE: 'Lateral-esquerdo',
  VOL: 'Volante',
  MC: 'Meio-campo',
  MEI: 'Meia-atacante',
  PD: 'Ponta-direita',
  PE: 'Ponta-esquerda',
  ATA: 'Atacante',
};

export const POSITION_GROUP: Record<Position, PositionGroup> = {
  GOL: 'GK',
  ZAG: 'DEF',
  LD: 'DEF',
  LE: 'DEF',
  VOL: 'MID',
  MC: 'MID',
  MEI: 'MID',
  PD: 'ATT',
  PE: 'ATT',
  ATA: 'ATT',
};

export const GROUP_LABEL: Record<PositionGroup, string> = {
  GK: 'Goleiros',
  DEF: 'Defensores',
  MID: 'Meio-campistas',
  ATT: 'Atacantes',
};

/** Posições "vizinhas": jogar nelas custa pouco. */
const NEIGHBORS: Record<Position, Position[]> = {
  GOL: [],
  ZAG: ['VOL', 'LD', 'LE'],
  LD: ['ZAG', 'PD', 'LE'],
  LE: ['ZAG', 'PE', 'LD'],
  VOL: ['MC', 'ZAG'],
  MC: ['VOL', 'MEI'],
  MEI: ['MC', 'ATA', 'PD', 'PE'],
  PD: ['PE', 'ATA', 'MEI', 'LD'],
  PE: ['PD', 'ATA', 'MEI', 'LE'],
  ATA: ['MEI', 'PD', 'PE'],
};

/**
 * Fator de adaptação do jogador à posição do slot:
 * 1.0 posição natural · 0.92 vizinha · 0.8 mesmo setor · 0.6 outro setor · 0.3 linha no gol / goleiro na linha.
 */
export function positionFit(natural: Position, slot: Position): number {
  if (natural === slot) return 1;
  if (natural === 'GOL' || slot === 'GOL') return 0.3;
  if (NEIGHBORS[natural].includes(slot)) return 0.92;
  if (POSITION_GROUP[natural] === POSITION_GROUP[slot]) return 0.8;
  return 0.6;
}

/** Pesos dos atributos no overall, por posição. Soma = 1. */
export const OVERALL_WEIGHTS: Record<Position, Attributes> = {
  GOL: { velocidade: 0.05, finalizacao: 0, passe: 0.15, drible: 0.05, defesa: 0.5, fisico: 0.25 },
  ZAG: { velocidade: 0.1, finalizacao: 0.02, passe: 0.1, drible: 0.03, defesa: 0.5, fisico: 0.25 },
  LD: { velocidade: 0.25, finalizacao: 0.03, passe: 0.17, drible: 0.1, defesa: 0.3, fisico: 0.15 },
  LE: { velocidade: 0.25, finalizacao: 0.03, passe: 0.17, drible: 0.1, defesa: 0.3, fisico: 0.15 },
  VOL: { velocidade: 0.08, finalizacao: 0.04, passe: 0.25, drible: 0.08, defesa: 0.35, fisico: 0.2 },
  MC: { velocidade: 0.1, finalizacao: 0.1, passe: 0.35, drible: 0.2, defesa: 0.13, fisico: 0.12 },
  MEI: { velocidade: 0.12, finalizacao: 0.2, passe: 0.3, drible: 0.28, defesa: 0.03, fisico: 0.07 },
  PD: { velocidade: 0.3, finalizacao: 0.2, passe: 0.15, drible: 0.28, defesa: 0.02, fisico: 0.05 },
  PE: { velocidade: 0.3, finalizacao: 0.2, passe: 0.15, drible: 0.28, defesa: 0.02, fisico: 0.05 },
  ATA: { velocidade: 0.2, finalizacao: 0.42, passe: 0.08, drible: 0.15, defesa: 0.02, fisico: 0.13 },
};

export function computeOverall(position: Position, attrs: Attributes): number {
  const w = OVERALL_WEIGHTS[position];
  const raw =
    attrs.velocidade * w.velocidade +
    attrs.finalizacao * w.finalizacao +
    attrs.passe * w.passe +
    attrs.drible * w.drible +
    attrs.defesa * w.defesa +
    attrs.fisico * w.fisico;
  return Math.round(raw);
}
