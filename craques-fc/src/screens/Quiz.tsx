import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { PlayerCard, RarityTag } from '@/components/PlayerCard.tsx';
import { RARITY_LABEL } from '@/domain/rarity.ts';
import type { QuizAnswerResult } from '@/domain/game.ts';
import { FieldCardOffer } from '@/components/FieldCardOffer.tsx';
import { ECONOMY } from '@/domain/economy.ts';
import { QUIZ_LEVELS, QUIZ_ROUND_SIZE, QUIZ_ROUND_WIN, QUIZ_RULES, QUIZ_SUBJECTS, quizLevelStatus, quizOf } from '@/domain/quiz/quiz.ts';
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
  /** acertos e erros da rodada, na ordem */
  results: boolean[];
}

/** Quiz Escolar: responda perguntas de Português, Matemática e Ciências e ganhe jogadores. */
export default function Quiz() {
  const { state, catalog, run, busy } = useReadyGame();
  const [subject, setSubject] = useState<QuizSubject | null>(state.quiz?.round?.subject ?? null);
  const [round, setRound] = useState<Round | null>(null);
  const [finished, setFinished] = useState<{ level: QuizLevel; result: QuizAnswerResult } | null>(null);
  const quiz = useMemo(() => quizOf(state, new Date()), [state]);
  const levels = quizLevelStatus(quiz);

  async function ask(level: QuizLevel) {
    const r = await run((b) => b.quizNext(subject, level), { pick: (x) => x.state });
    if (r) {
      setFinished(null);
      setRound({ attemptId: r.attemptId, question: r.question, level, choice: null, result: null, results: r.state.quiz?.round?.results ?? [] });
    }
  }

  async function answer(choice: number) {
    if (!round || round.result || busy) return;
    setRound({ ...round, choice });
    const r = await run((b) => b.quizAnswer(round.attemptId, choice), { pick: (x) => x.state });
    if (r) setRound((cur) => (cur ? { ...cur, result: r.result, results: r.result.round.results } : cur));
    else setRound((cur) => (cur ? { ...cur, choice: null } : cur));
  }

  if (finished) {
    const { level, result } = finished;
    const { correct } = result.round;
    const prize = result.reward;
    const missing = QUIZ_ROUND_WIN - correct;
    return (
      <div className="space-y-4" data-testid="quiz-summary">
        <Panel className={`bg-gradient-to-br text-center ${LEVEL_STYLE[level]}`}>
          <p className="text-5xl" aria-hidden="true">{correct === QUIZ_ROUND_SIZE ? '🏆' : prize ? '🎉' : '💪'}</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold uppercase">Fim da rodada!</h1>
          <p className="mt-1 text-lg">
            Você acertou <b>{correct} de {QUIZ_ROUND_SIZE}</b>
          </p>
          <p className="text-sm text-graphite-200">
            {prize ? (correct === QUIZ_ROUND_SIZE ? 'Rodada perfeita!' : 'Acertou a maioria. Muito bem!') : `Quase! ${missing === 1 ? 'Faltou 1 acerto' : `Faltaram ${missing} acertos`} para ganhar o jogador. Tente outra vez!`}
          </p>
        </Panel>
        {prize && (
          <motion.div initial={{ rotateY: 90, scale: 0.7 }} animate={{ rotateY: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12 }} className="flex flex-col items-center gap-2">
            <p className="font-display text-xl font-extrabold uppercase text-gold-gradient">Você ganhou um jogador!</p>
            <PlayerCard player={catalog.require(prize.playerId)} size="md" badge={prize.duplicate ? 'REPETIDA' : prize.isNew ? 'NOVA!' : undefined} />
            <RarityTag rarity={catalog.require(prize.playerId).rarity} />
            {prize.duplicate ? <p className="text-center text-xs text-graphite-300">Já estava no elenco (ou o elenco está cheio): foi para as repetidas do álbum.</p> : <FieldCardOffer playerId={prize.playerId} />}
          </motion.div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="navy" onClick={() => setFinished(null)}>
            Escolher nível
          </Button>
          <Button variant="green" disabled={busy} onClick={() => void ask(level)}>
            Nova rodada
          </Button>
        </div>
      </div>
    );
  }

  if (round) {
    const res = round.result;
    const { results } = round;
    const number = results.length + (res ? 0 : 1);
    const missing = QUIZ_ROUND_WIN - results.filter(Boolean).length;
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
              <span key={i} className={`h-2.5 flex-1 rounded-full ${i < results.length ? (results[i] ? 'bg-pitch-400' : 'bg-red-400') : i === number - 1 ? 'bg-gold-400' : 'bg-white/15'}`} />
            ))}
          </div>
        </div>
        <p className="text-xs font-bold text-gold-200">
          {missing <= 0 ? '🎁 Jogador garantido! Termine a rodada para receber.' : `🎁 ${missing === 1 ? 'Falta 1 acerto' : `Faltam ${missing} acertos`} para ganhar um jogador ${RARITY_LABEL[QUIZ_RULES[round.level].rarity]}`}
        </p>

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
              {res.round.finished ? (
                <Button
                  variant="green"
                  className="w-full"
                  onClick={() => {
                    setFinished({ level: round.level, result: res });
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
      <PageHeader title="Quiz Escolar" subtitle={`Acerte ${QUIZ_ROUND_WIN} de ${QUIZ_ROUND_SIZE} e ganhe um jogador!`} />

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

      {state.cards.length >= ECONOMY.maxSquadSize && (
        <p className="rounded-2xl bg-gold-500/15 p-3 text-sm text-gold-200">
          ⚠️ Seu elenco está cheio ({ECONOMY.maxSquadSize} jogadores): o prêmio iria para as repetidas. <Link to="/mercado" className="font-bold underline">Venda um jogador</Link> para abrir espaço.
        </p>
      )}

      <div className="space-y-3">
        {QUIZ_LEVELS.map((lvl) => {
          const st = levels.find((l) => l.level === lvl)!;
          const going = quiz.round?.level === lvl && quiz.round.subject === subject ? quiz.round.results.length : null;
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
                    {going !== null ? `Rodada em andamento: ${going} de ${QUIZ_ROUND_SIZE} respondidas` : `Hoje: ${st.today.correct} acerto(s) · ${st.today.prizes} jogador(es) ganho(s)`}
                  </p>
                </div>
                <Button size="sm" disabled={busy} onClick={() => void ask(lvl)} data-testid={`quiz-start-${lvl}`}>
                  {going !== null ? 'Continuar' : 'Jogar'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Panel>
        <SectionTitle>Como funciona</SectionTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm text-graphite-300">
          <li>Cada rodada tem {QUIZ_ROUND_SIZE} perguntas. Acertou a maioria ({QUIZ_ROUND_WIN} ou mais)? Ganha um jogador!</li>
          <li>Quanto mais difícil, melhor o jogador: Fácil → Comum, Médio → Raro, Difícil → Épico, Desafio → Lendário.</li>
          <li>Coloque os craques no time: quanto mais forte o time, mais jogos ele ganha.</li>
          <li>Errou? Sem problema: veja a explicação e siga para a próxima.</li>
          <li>Se sair no meio, a rodada fica guardada. Trocar de nível ou de matéria começa outra.</li>
        </ul>
        <p className="mt-3 text-xs text-graphite-400">
          Total: {quiz.totalCorrect} acerto(s) em {quiz.totalAnswered} resposta(s). Perguntas para 9 e 10 anos (4º e 5º ano).
        </p>
      </Panel>
    </div>
  );
}
