/**
 * Tipos e rótulos do Quiz Escolar (SEM gabarito — pode ir para o app em qualquer modo).
 * O banco de perguntas com as respostas fica em ./bank.ts.
 */
export type QuizSubject = 'portugues' | 'matematica' | 'ciencias';
export type QuizLevel = 'facil' | 'medio' | 'dificil' | 'desafio';

export interface QuizQuestion {
  id: string;
  subject: QuizSubject;
  level: QuizLevel;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

/** Versão do enunciado enviada ao jogador (sem gabarito). */
export type QuizPrompt = Omit<QuizQuestion, 'answer' | 'explanation'>;

export const QUIZ_SUBJECT_LABEL: Record<QuizSubject, string> = { portugues: 'Português', matematica: 'Matemática', ciencias: 'Ciências' };
export const QUIZ_SUBJECT_ICON: Record<QuizSubject, string> = { portugues: '📖', matematica: '➗', ciencias: '🔬' };
export const QUIZ_LEVEL_LABEL: Record<QuizLevel, string> = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil', desafio: 'Desafio' };

export function toPrompt(q: QuizQuestion): QuizPrompt {
  return { id: q.id, subject: q.subject, level: q.level, topic: q.topic, prompt: q.prompt, options: q.options };
}
