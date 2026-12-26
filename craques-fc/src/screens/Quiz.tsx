import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { PlayerCard, RarityTag } from '@/components/PlayerCard.tsx';
import type { QuizAnswerResult } from '@/domain/game.ts';
import { QUIZ_LEVELS, QUIZ_ROUND_SIZE, QUIZ_RULES, QUIZ_SUBJECTS, quizLevelStatus, quizOf } from '@/domain/quiz/quiz.ts';
import { QUIZ_LEVEL_LABEL, QUIZ_SUBJECT_ICON, QUIZ_SUBJECT_LABEL, type QuizLevel, type QuizPrompt, type QuizSubject } from '@/domain/quiz/questions.ts';

const LEVEL_STYLE: Record<QuizLevel, string> = {
  facil: 'from-graphite-600/60 to-graphite-800/60 border-white/15',
  medio: 'from-rare-500/40 to-navy-800/70 border-rare-400/50',
  dificil: 'from-epic-500/40 to-navy-800/70 border-epic-400/50',
  desafio: 'from-gold-500/40 to-navy-800/70 border-gold-400/60',
};
const LEVEL_ICON: Record<QuizLevel, string> = { facil: '⭐', medio: '⭐⭐', dificil: '⭐⭐⭐', desafio: '👑' };
const LETTERS = ['A', 'B', 'C', 'D'];

interface Round {
  attemptId: string;
  question: QuizPrompt;
  level: QuizLevel;
  choice: number | null;
  result: QuizAnswerResult | null;
}

/** Quiz Escolar: responda perguntas de Português, Matemática e Ciências e ganhe jogadores. */
export default function Quiz() {
  const { state, catalog, run, busy } = useReadyGame();
  const [subject, setSubject] = useState<QuizSubject | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  /** respostas da rodada atual (até QUIZ_ROUND_SIZE) */
  const [answers, setAnswers] = useState<QuizAnswerResult[]>([]);
  const [finished, setFinished] = useState<QuizLevel | null>(null);
  const quiz = useMemo(() => quizOf(state, new Date()), [state]);
  const levels = quizLevelStatus(quiz);

  async function ask(level: QuizLevel) {
    const r = await run((b) => b.quizNext(subject, level), { pick: (x) => x.state });
    if (r) setRound({ attemptId: r.attemptId, question: r.question, level, choice: null, result: null });
  }

  /** Começa uma rodada nova, com a contagem zerada. */
  async function startRound(level: QuizLevel) {
    setAnswers([]);
    setFinished(null);
    await ask(level);
  }

  async function answer(choice: number) {
    if (!round || round.result || busy) return;
    setRound({ ...round, choice });
    const r = await run((b) => b.quizAnswer(round.attemptId, choice), { pick: (x) => x.state });
    if (r) {
      setAnswers((list) => [...list, r.result]);
      setRound((cur) => (cur ? { ...cur, result: r.result } : cur));
    } else setRound((cur) => (cur ? { ...cur, choice: null } : cur));
  }

  if (finished) {
    const correct = answers.filter((a) => a.correct).length;
    const won = answers.flatMap((a) => (a.reward ? [a.reward] : []));
    return (
      <div className="space-y-4" data-testid="quiz-summary">
        <Panel className={`bg-gradient-to-br text-center ${LEVEL_STYLE[finished]}`}>
          <p className="text-5xl" aria-hidden="true">{correct === QUIZ_ROUND_SIZE ? '🏆' : correct > 0 ? '🎉' : '💪'}</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase">Fim da rodada!</h1>
          <p className="mt-1 text-lg">
            Você acertou <b>{correct} de {QUIZ_ROUND_SIZE}</b>
          </p>
          <p className="text-sm text-graphite-200">{correct === QUIZ_ROUND_SIZE ? 'Rodada perfeita!' : correct > 0 ? 'Muito bem, continue assim!' : 'Não desanime: a próxima vai ser melhor!'}</p>
        </Panel>
        {won.length > 0 && (
          <Panel>
            <SectionTitle>Jogadores que você ganhou</SectionTitle>
            <div className="flex flex-wrap justify-center gap-3">
              {won.map((r, i) => (
                <PlayerCard key={i} player={catalog.require(r.playerId)} size="sm" badge={r.duplicate ? 'REPETIDA' : r.isNew ? 'NOVA!' : undefined} />
              ))}
            </div>
          </Panel>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="navy" onClick={() => setFinished(null)}>
            Escolher nível
          </Button>
          <Button variant="green" disabled={busy} onClick={() => void startRound(finished)}>
            Nova rodada
          </Button>
        </div>
      </div>
    );
  }

  if (round) {
    const res = round.result;
    const number = answers.length + (res ? 0 : 1);
    const last = answers.length >= QUIZ_ROUND_SIZE;
    const reward = res?.reward ? catalog.get(res.reward.playerId) : undefined;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button size="sm" variant="ghost" onClick={() => setRound(null)}>
            ‹ Voltar
          </Button>
          <span className="rounded-full bg-black/30 px-3 py-1 text-xs font-bold">
            {QUIZ_SUBJECT_ICON[round.question.subject]} {QUIZ_SUBJECT_LABEL[round.question.subject]} · {QUIZ_LEVEL_LABEL[round.level]}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <p className="shrink-0 font-display text-lg font-bold uppercase" data-testid="quiz-progress">
            Pergunta {number} de {QUIZ_ROUND_SIZE}
          </p>
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {Array.from({ length: QUIZ_ROUND_SIZE }, (_, i) => (
              <span key={i} className={`h-2.5 flex-1 rounded-full ${answers[i] ? (answers[i].correct ? 'bg-pitch-400' : 'bg-red-400') : i === number - 1 ? 'bg-gold-400' : 'bg-white/15'}`} />
            ))}
          </div>
        </div>

        <Panel className={`bg-gradient-to-br ${LEVEL_STYLE[round.level]}`}>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-300">{round.question.topic}</p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight" data-testid="quiz-prompt">
            {round.question.prompt}
          </h2>
        </Panel>

        <div className="grid gap-2" role="group" aria-label="Alternativas">
          {round.question.options.map((opt, i) => {
            const isRight = res && i === res.correctIndex;
            const isWrongPick = res && i === round.choice && !res.correct;
            const picked = round.choice === i;
            return (
              <motion.button
                key={i}
                type="button"
                whileTap={!res ? { scale: 0.97 } : undefined}
                disabled={!!res || busy}
                onClick={() => void answer(i)}
                data-testid={`quiz-option-${i}`}
                className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold transition ${
                  isRight
                    ? 'border-pitch-400 bg-pitch-600/40'
                    : isWrongPick
                      ? 'border-red-400 bg-red-600/30'
                      : picked
                        ? 'border-gold-400 bg-gold-500/20'
                        : 'border-white/15 bg-navy-800/70 active:bg-navy-700'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/35 font-display text-xl font-extrabold">{isRight ? '✓' : isWrongPick ? '✗' : LETTERS[i]}</span>
                <span>{opt}</span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {res && (
            <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="space-y-3" aria-live="polite">
              <Panel className={res.correct ? 'border-pitch-400/60' : 'border-red-400/50'}>
                <p className={`font-display text-3xl font-extrabold uppercase ${res.correct ? 'text-pitch-300' : 'text-red-300'}`}>{res.correct ? 'Acertou! 🎉' : 'Quase! 💪'}</p>
                <p className="mt-1 text-graphite-200">
                  <b>Por quê?</b> {res.explanation}
                </p>
              </Panel>
              {reward && (
                <motion.div initial={{ rotateY: 90, scale: 0.7 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }} className="flex flex-col items-center gap-2">
                  <p className="font-display text-xl font-extrabold uppercase text-gold-gradient">Você ganhou um jogador!</p>
                  <PlayerCard player={reward} size="md" badge={res.reward!.duplicate ? 'REPETIDA' : res.reward!.isNew ? 'NOVA!' : undefined} />
                  <RarityTag rarity={reward.rarity} />
                  {res.reward!.duplicate && <p className="text-center text-xs text-graphite-300">Já estava no elenco (ou o elenco está cheio): foi para as repetidas do álbum.</p>}
                </motion.div>
              )}
              {last ? (
                <Button
                  variant="green"
                  className="w-full"
                  onClick={() => {
                    setFinished(round.level);
                    setRound(null);
                  }}
                >
                  Ver resultado ›
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="navy" onClick={() => setRound(null)}>
                    Escolher nível
                  </Button>
                  <Button variant="green" disabled={busy} onClick={() => void ask(round.level)}>
                    Próxima ›
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Quiz Escolar" subtitle="Acertou, ganhou jogador! Quanto mais difícil, mais raro." />

      <Panel>
        <SectionTitle>Matéria</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {[null, ...QUIZ_SUBJECTS].map((s) => (
            <button
              key={s ?? 'todas'}
              type="button"
              onClick={() => setSubject(s)}
              aria-pressed={subject === s}
              className={`rounded-2xl px-3 py-3 text-left font-display text-lg font-bold uppercase ${subject === s ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}
            >
              {s ? `${QUIZ_SUBJECT_ICON[s]} ${QUIZ_SUBJECT_LABEL[s]}` : '🎲 Misturado'}
            </button>
          ))}
        </div>
      </Panel>

      <div className="space-y-3">
        {QUIZ_LEVELS.map((lvl) => {
          const st = levels.find((l) => l.level === lvl)!;
          return (
            <div key={lvl} className={`rounded-3xl border bg-gradient-to-br p-4 ${LEVEL_STYLE[lvl]}`}>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <p className="font-display text-2xl font-extrabold uppercase leading-none">
                    {LEVEL_ICON[lvl]} {QUIZ_LEVEL_LABEL[lvl]}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-graphite-200">
                    <span>Prêmio:</span> <RarityTag rarity={QUIZ_RULES[lvl].rarity} />
                  </div>
                  <p className="mt-1 text-xs text-graphite-300">
                    {`Hoje: ${st.today.correct} acerto(s) · ${st.today.prizes} jogador(es) ganho(s)`}
                  </p>
                </div>
                <Button size="sm" disabled={busy} onClick={() => void startRound(lvl)} data-testid={`quiz-start-${lvl}`}>
                  Jogar
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Panel>
        <SectionTitle>Como funciona</SectionTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm text-graphite-300">
          <li>Cada acerto vale um jogador: Fácil → Comum, Médio → Raro, Difícil → Épico, Desafio → Lendário.</li>
          <li>Cada rodada tem {QUIZ_ROUND_SIZE} perguntas. No fim, veja o resultado e, se quiser, comece outra.</li>
          <li>Todos os níveis ficam abertos: jogue quando quiser.</li>
          <li>Errou? Sem problema: veja a explicação e tente outra pergunta.</li>
          <li>Pular uma pergunta conta como erro.</li>
        </ul>
        <p className="mt-3 text-xs text-graphite-400">
          Total: {quiz.totalCorrect} acerto(s) em {quiz.totalAnswered} resposta(s). Perguntas para 9 e 10 anos (4º e 5º ano).
        </p>
      </Panel>
    </div>
  );
}
