/**
 * Centro de treinamento.
 *
 * - até TRAINING_RULES.perDay treinos por dia; cada jogador treina uma vez por dia (depois descansa);
 * - a criança escolhe o atributo e para o marcador o mais perto possível do centro (0–100);
 * - quanto melhor a mira, mais XP e mais pontos no atributo. Os pontos valem de verdade nas partidas.
 */
import { missionDay } from './progression.ts';
import type { Attributes, GameState, TrainingState } from './types.ts';

export const TRAINING_RULES = {
  perDay: 5,
  /** máximo de pontos ganhos em treino, por atributo de cada carta */
  maxPerAttribute: 6,
} as const;

export const ATTRIBUTE_LABEL: Record<keyof Attributes, string> = {
  velocidade: 'Velocidade',
  finalizacao: 'Finalização',
  passe: 'Passe',
  drible: 'Drible',
  defesa: 'Defesa',
  fisico: 'Físico',
};

export type TrainingQuality = 'otimo' | 'bom' | 'regular';

export const TRAINING_EFFECT: Record<TrainingQuality, { min: number; xp: number; points: number; label: string }> = {
  otimo: { min: 85, xp: 60, points: 2, label: 'Treino perfeito!' },
  bom: { min: 50, xp: 40, points: 1, label: 'Bom treino!' },
  regular: { min: 0, xp: 20, points: 1, label: 'Treino feito!' },
};

export function trainingQuality(accuracy: number): TrainingQuality {
  return accuracy >= TRAINING_EFFECT.otimo.min ? 'otimo' : accuracy >= TRAINING_EFFECT.bom.min ? 'bom' : 'regular';
}

/** Situação do dia (zera quando muda o dia, no fuso de Brasília). */
export function trainingOf(s: Pick<GameState, 'training'>, now: Date): TrainingState {
  const day = missionDay(now);
  const t = s.training;
  if (t?.day === day) return t;
  return { day, trained: [], total: t?.total ?? 0 };
}

export interface TrainingResult {
  cardId: string;
  attribute: keyof Attributes;
  quality: TrainingQuality;
  xp: number;
  /** pontos ganhos de fato (pode ser menor que o do treino quando chega ao limite) */
  points: number;
  levelBefore: number;
  levelAfter: number;
}
