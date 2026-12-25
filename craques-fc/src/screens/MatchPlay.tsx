import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { useToast } from '@/components/ui/Toast.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Sheet } from '@/components/ui/Sheet.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { ChampionshipOutcome } from '@/components/ChampionshipOutcome.tsx';
import { LevelUpPrize } from '@/components/LevelUpPrize.tsx';
import { Crest } from '@/components/Crest.tsx';
import { advance, applyDecision, createMatch, liveView, STRATEGIES, STRATEGY_LABEL, type MatchEvent, type MatchResult } from '@/domain/match/engine.ts';
import { FORMATIONS } from '@/domain/squad.ts';
import type { StartedMatch } from '@/services/backend.ts';
import type { ChampionshipUpdate } from '@/domain/game.ts';
import type { LevelUp, Strategy } from '@/domain/types.ts';

const PAUSES = [15, 30, 45, 60, 75];
const EVENT_ICON: Partial<Record<MatchEvent['type'], string>> = { gol: '⚽', defesa: '🧤', fora: '💨', penalti: '🎯', falta: '🌀', escanteio: '🚩', sub: '🔁', estrategia: '📣', formacao: '📐', intervalo: '⏸️', fim: '🏁', inicio: '🟢' };

function StatRow({ label, home, away, suffix = '' }: { label: string; home: number; away: number; suffix?: string }) {
  const total = Math.max(1, home + away);
  return (
    <div>
      <div className="flex justify-between text-sm font-bold">
        <span>
          {home}
          {suffix}
        </span>
        <span className="text-graphite-300">{label}</span>
        <span>
          {away}
          {suffix}
        </span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-black/40">
        <div className="bg-gold-400" style={{ width: `${(home / total) * 100}%` }} />
        <div className="flex-1 bg-sky-500" />
      </div>
    </div>
  );
}

function ResultView({ result, coins, gate, championship, levelUps, validated, started, onExit }: { result: MatchResult; coins: number; gate: number; championship?: ChampionshipUpdate; levelUps: LevelUp[]; validated: boolean; started: StartedMatch; onExit: (to: string) => void }) {
  const { state } = useReadyGame();
  const outcome = result.homeGoals > result.awayGoals ? 'VITÓRIA!' : result.homeGoals === result.awayGoals ? 'EMPATE' : 'DERROTA';
  const color = result.homeGoals > result.awayGoals ? 'text-gold-gradient' : result.homeGoals === result.awayGoals ? 'text-white' : 'text-red-400';
  const goals = result.events.filter((e) => e.type === 'gol');
  const top = [...result.players].sort((a, b) => b.rating - a.rating).slice(0, 5);
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
      <div className="text-center">
        <motion.h1 initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} className={`font-display text-6xl font-extrabold ${color}`}>
          {outcome}
        </motion.h1>
        <p className="font-display text-5xl font-extrabold">
          {result.homeGoals} x {result.awayGoals}
        </p>
        <p className="text-sm text-graphite-300">
          {state.club.name} x {started.opponent.name}
        </p>
        {started.competition && (
          <p className="text-xs font-bold text-gold-300">
            {started.competition.name} · {started.competition.round}
          </p>
        )}
        <p className="mt-2 text-2xl text-gold-300">
          + <Coins value={coins} size={22} />
        </p>
        {gate > 0 && (
          <p className="text-sm text-gold-200">
            🎟️ Bilheteria: + <Coins value={gate} size={14} />
          </p>
        )}
        <p className={`mt-1 text-xs font-semibold ${validated ? 'text-pitch-400' : 'text-graphite-500'}`}>{validated ? '✓ Resultado validado no servidor' : 'Modo demonstração: resultado calculado neste aparelho'}</p>
      </div>
      {championship && <ChampionshipOutcome update={championship} />}
      {levelUps.map((l) => (
        <LevelUpPrize key={l.level} levelUp={l} />
      ))}
      <div className="panel space-y-2 rounded-3xl p-4">
        <StatRow label="Posse de bola" home={result.stats.home.possession} away={result.stats.away.possession} suffix="%" />
        <StatRow label="Finalizações" home={result.stats.home.shots} away={result.stats.away.shots} />
        <StatRow label="No gol" home={result.stats.home.onTarget} away={result.stats.away.onTarget} />
        <StatRow label="Passes" home={result.stats.home.passes} away={result.stats.away.passes} />
        <StatRow label="Defesas do goleiro" home={result.stats.home.saves} away={result.stats.away.saves} />
      </div>
      {goals.length > 0 && (
        <div className="panel rounded-3xl p-4">
          <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Gols</p>
          <ul className="space-y-1 text-sm">
            {goals.map((g, i) => (
              <li key={i} className={g.side === 'home' ? '' : 'text-sky-300'}>
                {g.minute}' — {g.text.replace(/^GOOOL do .*?! /, '')}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="panel rounded-3xl p-4">
        <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Melhores em campo</p>
        <ul className="space-y-1">
          {top.map((p) => (
            <li key={p.cardId} className="flex items-center justify-between text-sm">
              <span className={p.side === 'home' ? 'font-bold' : 'text-sky-300'}>
                {p.cardId === result.mvp.cardId ? '⭐ ' : ''}
                {p.name}
                {p.goals ? ` · ${p.goals} gol(s)` : ''}
                {p.assists ? ` · ${p.assists} assist.` : ''}
              </span>
              <span className="rounded-md bg-black/40 px-2 font-display text-lg font-bold">{p.rating.toFixed(1)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="navy" onClick={() => onExit('/')}>
          Início
        </Button>
        {championship ? (
          <Button variant="green" onClick={() => onExit(championship.status === 'penaltis' ? '/penaltis' : `/campeonatos?c=${championship.competitionId}`)}>
            {championship.status === 'penaltis' ? '🥅 Pênaltis' : 'Campeonato'}
          </Button>
        ) : (
          <Button variant="green" onClick={() => onExit('/partidas')}>
            Jogar de novo
          </Button>
        )}
      </div>
    </motion.div>
  );
}

export default function MatchPlay() {
  const location = useLocation();
  const started = location.state as StartedMatch | null;
  if (!started?.matchId) return <Navigate to="/partidas" replace />;
  return <MatchPlayInner started={started} />;
}

function MatchPlayInner({ started }: { started: StartedMatch }) {
  const { state, run } = useReadyGame();
  const toast = useToast();
  const navigate = useNavigate();
  const live = useRef(createMatch(started.input));
  const [, force] = useState(0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [subOpen, setSubOpen] = useState(false);
  const [subOut, setSubOut] = useState<string | null>(null);
  const [final, setFinal] = useState<{ result: MatchResult; coins: number; gate: number; championship?: ChampionshipUpdate; levelUps: LevelUp[]; validated: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const interactive = started.mode === 'interativo';
  const view = liveView(live.current);
  const events = live.current.events;
  const lastGoal = useMemo(() => [...events].reverse().find((e) => e.type === 'gol'), [events.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = useCallback(async () => {
    if (sending) return;
    setSending(true);
    const r = await run((b) => b.finishMatch(started.matchId, live.current.decisions), { pick: (x) => x.state });
    if (r) setFinal({ result: r.result, coins: r.coins, gate: r.gate, championship: r.championship, levelUps: r.levelUps, validated: r.validated });
    setSending(false);
  }, [run, sending, started.matchId]);

  useEffect(() => {
    if (!running || view.finished) return;
    const id = setInterval(() => {
      const m = live.current;
      const next = m.minute + 1;
      advance(m, next);
      force((x) => x + 1);
      if (m.finished) setRunning(false);
      else if (interactive && PAUSES.includes(m.minute)) setRunning(false);
    }, 260 / speed);
    return () => clearInterval(id);
  }, [running, speed, interactive, view.finished]);

  useEffect(() => {
    if (view.finished && !final && !sending) void finish();
  }, [view.finished, final, sending, finish]);

  const decide = (fn: () => void) => {
    try {
      fn();
      force((x) => x + 1);
    } catch (e) {
      toast.show({ kind: 'error', text: e instanceof Error ? e.message : 'Ação inválida' });
    }
  };

  if (final) {
    return (
      <div className="stadium-bg min-h-dvh px-4 py-6">
        <div className="mx-auto max-w-md">
          <ResultView result={final.result} coins={final.coins} gate={final.gate} championship={final.championship} levelUps={final.levelUps} validated={final.validated} started={started} onExit={(to) => navigate(to, { replace: true })} />
        </div>
      </div>
    );
  }

  return (
    <div className="stadium-bg flex min-h-dvh flex-col">
      {/* Placar */}
      <div className="safe-top sticky top-0 z-20 bg-navy-950/90 px-4 pb-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <div className="flex w-24 flex-col items-center">
            <Crest identity={state.club} size={44} />
            <span className="truncate font-display text-sm font-bold uppercase">{state.club.shortName}</span>
          </div>
          <div className="text-center">
            <AnimatePresence mode="popLayout">
              <motion.p key={`${view.score[0]}-${view.score[1]}`} initial={{ scale: 1.6, color: '#e9c75a' }} animate={{ scale: 1, color: '#ffffff' }} className="font-display text-5xl font-extrabold tabular-nums">
                {view.score[0]} - {view.score[1]}
              </motion.p>
            </AnimatePresence>
            <p className="font-display text-xl font-bold text-pitch-400" aria-live="polite">
              {view.minute}'
            </p>
          </div>
          <div className="flex w-24 flex-col items-center">
            <span className="grid h-11 w-11 place-items-center rounded-full border-2 font-display text-sm font-extrabold" style={{ background: started.opponent.kit[0], borderColor: started.opponent.kit[1], color: started.opponent.kit[1] }}>
              {started.opponent.name.slice(0, 2).toUpperCase()}
            </span>
            <span className="max-w-24 truncate font-display text-sm font-bold uppercase">{started.opponent.name}</span>
          </div>
        </div>
        <div className="mx-auto mt-2 flex h-2 max-w-md overflow-hidden rounded-full" aria-label={`Posse de bola ${view.possession}%`}>
          <div className="bg-gold-400 transition-all" style={{ width: `${view.possession}%` }} />
          <div className="flex-1 bg-sky-500" />
        </div>
        <div className="mx-auto mt-1 h-1 max-w-md overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-pitch-400" style={{ width: `${(view.minute / 90) * 100}%` }} />
        </div>
      </div>

      {/* Lance de gol */}
      <AnimatePresence>
        {lastGoal && view.minute - lastGoal.minute < 3 && !view.finished && (
          <motion.div key={lastGoal.minute + lastGoal.text} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none fixed inset-x-0 top-1/3 z-30 text-center">
            <p className={`font-display text-7xl font-extrabold drop-shadow-xl ${lastGoal.side === 'home' ? 'text-gold-gradient' : 'text-sky-300'}`}>GOOOL!</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Narração */}
      <div className="mx-auto w-full max-w-md flex-1 px-4 py-3">
        <ul className="space-y-1.5">
          {[...events].reverse().slice(0, 14).map((e, i) => (
            <motion.li key={`${events.length - i}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className={`flex gap-2 rounded-xl px-3 py-2 text-sm ${e.type === 'gol' ? (e.side === 'home' ? 'bg-gold-500/25 font-bold' : 'bg-sky-500/25 font-bold') : 'bg-black/25'}`}>
              <span className="w-8 shrink-0 font-display font-bold text-graphite-300">{e.minute}'</span>
              <span aria-hidden="true">{EVENT_ICON[e.type] ?? '•'}</span>
              <span>{e.text}</span>
            </motion.li>
          ))}
        </ul>
      </div>

      {/* Controles */}
      <div className="safe-bottom sticky bottom-0 z-20 border-t border-white/10 bg-navy-950/95 px-4 pt-3 backdrop-blur">
        <div className="mx-auto max-w-md space-y-2">
          {view.finished ? (
            <p className="py-3 text-center font-display text-xl font-bold uppercase text-gold-300">{sending ? 'Validando resultado…' : 'Fim de jogo!'}</p>
          ) : (
            <>
              {interactive && (
                <>
                  <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Estratégia">
                    {STRATEGIES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={view.homeStrategy === s}
                        onClick={() => decide(() => applyDecision(live.current, { minute: live.current.minute, type: 'strategy', strategy: s as Strategy }))}
                        className={`rounded-xl py-2 font-display text-sm font-bold uppercase ${view.homeStrategy === s ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}
                      >
                        {STRATEGY_LABEL[s]}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button size="sm" variant="navy" disabled={view.subsLeft === 0} onClick={() => { setRunning(false); setSubOpen(true); }}>
                      Substituir ({view.subsLeft})
                    </Button>
                    <select
                      aria-label="Formação"
                      value={view.homeFormation}
                      onChange={(e) => decide(() => applyDecision(live.current, { minute: live.current.minute, type: 'formation', formationId: e.target.value }))}
                      className="rounded-xl border border-white/15 bg-navy-800 px-2 font-display font-bold"
                    >
                      {FORMATIONS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div className="flex gap-2 pb-1">
                <Button className="flex-1" variant={running ? 'navy' : 'green'} onClick={() => setRunning((r) => !r)}>
                  {running ? '⏸ Pausar' : view.minute === 0 ? '▶ Começar' : '▶ Continuar'}
                </Button>
                <Button variant="navy" onClick={() => setSpeed((s) => (s === 1 ? 3 : s === 3 ? 8 : 1))} aria-label="Velocidade">
                  {speed}×
                </Button>
                {!interactive && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      advance(live.current, 90);
                      force((x) => x + 1);
                      setRunning(false);
                    }}
                  >
                    Fim ⏭
                  </Button>
                )}
              </div>
              {interactive && !running && PAUSES.includes(view.minute) && <p className="pb-1 text-center text-xs text-gold-300">Pausa técnica: ajuste o time e toque em Continuar.</p>}
            </>
          )}
        </div>
      </div>

      <Sheet open={subOpen} onClose={() => { setSubOpen(false); setSubOut(null); }} title={subOut ? 'Quem entra?' : 'Quem sai?'}>
        <ul className="space-y-1.5">
          {(subOut ? view.bench.map((b) => ({ cardId: b.cardId, name: b.name, position: b.position, stamina: 100, role: b.position })) : view.onField).map((p) => (
            <li key={p.cardId}>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl bg-white/5 px-3 py-2 text-left"
                onClick={() => {
                  if (!subOut) return setSubOut(p.cardId);
                  decide(() => applyDecision(live.current, { minute: live.current.minute, type: 'sub', outCardId: subOut, inCardId: p.cardId }));
                  setSubOut(null);
                  setSubOpen(false);
                }}
              >
                <span className="w-10 font-display font-bold text-gold-300">{p.position}</span>
                <span className="flex-1 font-semibold">{p.name}</span>
                <span className="w-24">
                  <span className="block h-2 overflow-hidden rounded-full bg-black/40">
                    <span className={`block h-full ${p.stamina > 60 ? 'bg-pitch-400' : p.stamina > 35 ? 'bg-yellow-400' : 'bg-red-500'}`} style={{ width: `${p.stamina}%` }} />
                  </span>
                  <span className="text-[10px] text-graphite-300">fôlego {p.stamina}%</span>
                </span>
              </button>
            </li>
          ))}
          {subOut && view.bench.length === 0 && <li className="text-sm text-graphite-300">Sem reservas no banco.</li>}
        </ul>
      </Sheet>
    </div>
  );
}
