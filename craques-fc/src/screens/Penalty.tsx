import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { listOpponents } from '@/domain/opponents.ts';
import { ChampionshipOutcome } from '@/components/ChampionshipOutcome.tsx';
import { getCompetition } from '@/domain/championship.ts';
import { DIFFICULTY_LABEL, type Difficulty } from '@/domain/economy.ts';
import { penaltyOf, type PenaltyKickResult } from '@/domain/game.ts';
import { DIVE_LABEL, PENALTY_RULES, ZONE_LABEL, penaltyTeam, shootoutStatus, type DiveSide, type PenaltyKick, type PenaltySession, type ShotZone } from '@/domain/penalty.ts';

const DIFFS: Difficulty[] = ['facil', 'medio', 'dificil', 'lenda'];
const DIFF_STYLE: Record<Difficulty, string> = { facil: 'bg-pitch-500', medio: 'bg-sky-500', dificil: 'bg-orange-500', lenda: 'bg-purple-600' };
const ANIM_MS = 1500;

// geometria do gol (em % da largura e px de altura do campo)
const GOAL_TOP = 16;
const GOAL_H = 150;
const COL_X = ['23%', '50%', '77%'];
const ROW_Y = [GOAL_TOP + 38, GOAL_TOP + 112];

function ballTarget(k: PenaltyKick): { left: string; top: number } {
  const col = k.zone % 3;
  const high = k.zone < 3;
  if (k.result === 'fora') {
    if (!high && col !== 1) return { left: col === 0 ? '4%' : '96%', top: ROW_Y[1]! };
    return { left: COL_X[col]!, top: -6 };
  }
  return { left: COL_X[col]!, top: ROW_Y[high ? 0 : 1]! };
}

function keeperTarget(k: PenaltyKick | null): { left: string; top: number; rotate: number } {
  if (!k) return { left: '50%', top: GOAL_TOP + 78, rotate: 0 };
  const high = k.zone < 3 && k.dive === k.zone % 3;
  return { left: COL_X[k.dive]!, top: high ? GOAL_TOP + 40 : GOAL_TOP + 92, rotate: k.dive === 0 ? -70 : k.dive === 2 ? 70 : 0 };
}

function Dots({ kicks, side }: { kicks: PenaltyKick[]; side: 'casa' | 'fora' }) {
  const mine = kicks.filter((k) => k.side === side);
  const slots = Math.max(PENALTY_RULES.rounds, mine.length);
  return (
    <div className="flex flex-wrap gap-1" aria-label={side === 'casa' ? 'Suas cobranças' : 'Cobranças do adversário'}>
      {Array.from({ length: slots }, (_, i) => {
        const k = mine[i];
        const cls = !k ? 'bg-white/15' : k.result === 'gol' ? 'bg-pitch-500' : 'bg-red-500';
        return <span key={i} className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold ${cls}`}>{k ? (k.result === 'gol' ? '✓' : '✗') : ''}</span>;
      })}
    </div>
  );
}

/** Disputa de pênaltis: a criança cobra e defende, um pênalti de cada vez. */
export default function Penalty() {
  const { state, catalog, run, busy } = useReadyGame();
  const pen = penaltyOf(state, new Date());
  const [tier, setTier] = useState<Difficulty>('facil');
  const [anim, setAnim] = useState<PenaltyKick | null>(null);
  const [final, setFinal] = useState<PenaltyKickResult | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const opponents = useMemo(() => listOpponents(catalog), [catalog]);
  const myTeam = useMemo(() => penaltyTeam(state.club.name, [state.club.primary, state.club.secondary], state.cards, catalog), [state.cards, state.club, catalog]);
  const session: PenaltySession | null = final?.session ?? pen.pending;

  async function start(opponentId: string) {
    setFinal(null);
    setAnim(null);
    await run((b) => b.penaltyStart(opponentId));
  }

  async function choose(choice: number) {
    if (!session || anim || busy) return;
    const r = await run((b) => b.penaltyKick(session.id, choice), { pick: (x) => x.state });
    if (!r) return;
    setAnim(r.result.kick);
    if (r.result.status.finished) setFinal(r.result);
    timer.current = setTimeout(() => setAnim(null), ANIM_MS);
  }

  // ------------------------------------------------------------------ início
  if (!session) {
    const left = Math.max(0, PENALTY_RULES.rewardedWinsPerDay - pen.rewardedToday);
    return (
      <div className="space-y-4">
        <PageHeader title="Pênaltis" subtitle="Cobre e defenda. Quem fizer mais gols vence!" />
        <Panel>
          <p className="text-sm">
            São <b>5 cobranças</b> para cada time e, se empatar, <b>morte súbita</b>. Na sua vez de bater, escolha o canto. Na vez do adversário, escolha para onde o seu goleiro pula.
          </p>
          <p className="mt-2 text-sm">
            Vitória: <Coins value={PENALTY_RULES.winCoins} size={14} /> · prêmios restantes hoje: <b>{left}</b> de {PENALTY_RULES.rewardedWinsPerDay}
          </p>
          <p className="mt-2 text-xs text-graphite-300">
            Seus batedores: {myTeam.takers.map((t) => t.name).join(', ')} · Goleiro: {myTeam.keeper.name}
          </p>
          <p className="mt-1 text-xs text-graphite-500">
            Disputas: {pen.played} · Vitórias: {pen.wins}
          </p>
        </Panel>
        <div className="flex gap-2" role="tablist" aria-label="Dificuldade">
          {DIFFS.map((d) => (
            <button key={d} type="button" role="tab" aria-selected={tier === d} onClick={() => setTier(d)} className={`flex-1 rounded-xl px-2 py-2 font-display text-sm font-bold uppercase ${tier === d ? `${DIFF_STYLE[d]} text-white` : 'bg-black/30 text-graphite-300'}`}>
              {DIFFICULTY_LABEL[d]}
            </button>
          ))}
        </div>
        <ul className="space-y-2">
          {opponents
            .filter((o) => o.difficulty === tier)
            .map((o) => (
              <li key={o.id} className="panel flex items-center gap-3 rounded-2xl p-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 font-display text-sm font-extrabold" style={{ background: o.kit[0], borderColor: o.kit[1], color: o.kit[1] }} aria-hidden="true">
                  {o.name.slice(0, 2).toUpperCase()}
                </span>
                <p className="min-w-0 flex-1 truncate font-display text-lg font-bold uppercase leading-tight">{o.name}</p>
                <Button size="sm" variant="green" disabled={busy} onClick={() => start(o.id)}>
                  Desafiar
                </Button>
              </li>
            ))}
        </ul>
        <p className="text-center text-[11px] text-graphite-500">Adversários fictícios. Se sair no meio, a disputa continua de onde parou; começar outra conta como derrota.</p>
      </div>
    );
  }

  // ------------------------------------------------------------------ disputa
  const shownKicks = anim ? session.kicks.slice(0, -1) : session.kicks;
  const st = shootoutStatus(shownKicks);
  const done = !!final && !anim;
  const shooting = st.next === 'casa';
  const keeperKit = (anim ? anim.side === 'fora' : !shooting) ? session.home.kit : session.away.kit;
  const nextKicker = shooting ? session.home.takers[st.homeTaken % session.home.takers.length]! : session.away.takers[st.awayTaken % session.away.takers.length]!;
  const ball = anim ? ballTarget(anim) : { left: '50%', top: 232 };
  const keeper = keeperTarget(anim);
  const verdict = anim ? (anim.result === 'gol' ? 'GOOOL!' : anim.result === 'defesa' ? 'DEFENDEU!' : 'PRA FORA!') : null;
  const goodForMe = anim ? (anim.side === 'casa') === (anim.result === 'gol') : false;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Link to={session.tie ? `/campeonatos?c=${session.tie}` : '/partidas'} className="text-sm font-bold text-gold-400">{session.tie ? '‹ Campeonato' : '‹ Partidas'}</Link>
        <span className="rounded-full bg-black/30 px-3 py-1 text-xs font-bold">🥅 {session.tie ? `Desempate · ${getCompetition(session.tie)?.name ?? ''}` : `Pênaltis · ${DIFFICULTY_LABEL[session.difficulty]}`}</span>
      </div>

      <Panel>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold uppercase">{session.home.name}</p>
            <Dots kicks={shownKicks} side="casa" />
          </div>
          <p className="font-display text-4xl font-extrabold tabular-nums" data-testid="penalty-score">
            {st.homeGoals} <span className="text-graphite-500">x</span> {st.awayGoals}
          </p>
          <div className="min-w-0 text-right">
            <p className="truncate font-display text-base font-bold uppercase">{session.away.name}</p>
            <div className="flex justify-end">
              <Dots kicks={shownKicks} side="fora" />
            </div>
          </div>
        </div>
        {st.suddenDeath && !done && <p className="mt-2 text-center font-display text-sm font-bold uppercase text-gold-400">⚡ Morte súbita!</p>}
      </Panel>

      {/* campo e gol */}
      <div className="relative h-[262px] overflow-hidden rounded-3xl bg-gradient-to-b from-pitch-600 to-pitch-800" aria-hidden={!shooting || !!anim || done}>
        <div className="absolute inset-x-0 top-[178px] h-px bg-white/40" />
        <div className="absolute left-1/2 top-[228px] h-2 w-2 -translate-x-1/2 rounded-full bg-white/70" />
        <div
          className="absolute left-[10%] right-[10%] rounded-t-md border-4 border-b-0 border-white"
          style={{ top: GOAL_TOP, height: GOAL_H, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.18) 0 1px, transparent 1px 12px), repeating-linear-gradient(90deg, rgba(255,255,255,.18) 0 1px, transparent 1px 12px)' }}
        />
        {/* goleiro */}
        <motion.div
          key={`gk-${session.kicks.length}-${anim ? 'a' : 'i'}`}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          initial={false}
          animate={{ left: keeper.left, top: keeper.top, rotate: keeper.rotate }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          <div className="flex flex-col items-center">
            <div className="h-6 w-6 rounded-full bg-amber-200" />
            <div className="-mt-1 h-12 w-14 rounded-t-2xl border-2" style={{ background: keeperKit[0], borderColor: keeperKit[1] }} />
          </div>
        </motion.div>
        {/* bola */}
        <motion.div
          key={`ball-${session.kicks.length}-${anim ? 'a' : 'i'}`}
          className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl"
          initial={anim ? { left: '50%', top: 232, scale: 1.2 } : false}
          animate={{ left: ball.left, top: ball.top, scale: anim ? 0.75 : 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          ⚽
        </motion.div>
        {/* cantos para chutar */}
        {shooting && !anim && !done && (
          <div className="absolute left-[10%] right-[10%] grid grid-cols-3 grid-rows-2 gap-1 p-1" style={{ top: GOAL_TOP, height: GOAL_H }}>
            {([0, 1, 2, 3, 4, 5] as ShotZone[]).map((z) => (
              <button key={z} type="button" disabled={busy} onClick={() => choose(z)} aria-label={`Chutar ${ZONE_LABEL[z]}`} className="rounded-lg border-2 border-dashed border-gold-300/70 bg-gold-400/10 text-2xl text-gold-200 active:bg-gold-400/40">
                🎯
              </button>
            ))}
          </div>
        )}
        <AnimatePresence>
          {verdict && (
            <motion.p
              key={`v-${session.kicks.length}`}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ delay: 0.45 }}
              className={`absolute inset-x-0 top-[186px] text-center font-display text-4xl font-extrabold drop-shadow ${goodForMe ? 'text-gold-300' : 'text-red-300'}`}
              role="status"
            >
              {verdict}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* instruções e botões */}
      {done && final ? (
        <Panel className={final.status.outcome === 'vitoria' ? 'border-gold-400/60' : ''}>
          <p className="text-center font-display text-3xl font-extrabold uppercase" data-testid="penalty-result">
            {final.status.outcome === 'vitoria' ? '🏆 Você venceu!' : final.status.outcome === 'derrota' ? 'Não foi dessa vez' : 'Empate'}
          </p>
          <p className="mt-1 text-center text-sm">
            {session.home.name} {final.status.homeGoals} x {final.status.awayGoals} {session.away.name}
          </p>
          {final.championship && (
            <div className="mt-3">
              {final.status.outcome === 'empate' && <p className="mb-2 text-center text-sm">Empate até o fim! A vaga foi decidida no sorteio.</p>}
              <ChampionshipOutcome update={final.championship} />
            </div>
          )}
          {!final.championship && final.status.outcome === 'vitoria' && (
            <p className="mt-2 text-center text-sm">
              {final.coins > 0 ? (
                <>
                  Prêmio: <Coins value={final.coins} size={14} />
                </>
              ) : (
                'Os prêmios de pênaltis de hoje já foram ganhos. Volte amanhã para mais moedas!'
              )}
            </p>
          )}
          {final.championship ? (
            <Link to={`/campeonatos?c=${final.championship.competitionId}`} className="mt-3 grid place-items-center rounded-xl bg-pitch-500 py-2.5 font-display font-bold uppercase">
              Voltar ao campeonato
            </Link>
          ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="green" onClick={() => setFinal(null)}>
              Jogar de novo
            </Button>
            <Link to="/partidas" className="grid place-items-center rounded-xl bg-black/30 font-display font-bold uppercase">
              Sair
            </Link>
          </div>
          )}
        </Panel>
      ) : anim ? (
        <Panel>
          <p className="text-center text-sm">
            {anim.kicker} chutou {ZONE_LABEL[anim.zone]} e o goleiro pulou {DIVE_LABEL[anim.dive]}.
          </p>
        </Panel>
      ) : shooting ? (
        <Panel>
          <p className="text-center font-display text-xl font-bold uppercase text-gold-400">Sua vez de bater!</p>
          <p className="text-center text-sm">
            Cobrador: <b>{nextKicker.name}</b>. Toque no canto do gol onde quer chutar.
          </p>
          <p className="mt-1 text-center text-[11px] text-graphite-400">Dica: no alto é mais difícil de defender, mas a bola pode ir para fora.</p>
        </Panel>
      ) : (
        <Panel>
          <p className="text-center font-display text-xl font-bold uppercase text-gold-400">Sua vez de defender!</p>
          <p className="text-center text-sm">
            {nextKicker.name} vai bater. Para onde o goleiro <b>{session.home.keeper.name}</b> pula?
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {([0, 1, 2] as DiveSide[]).map((d) => (
              <Button key={d} size="sm" variant={d === 1 ? 'gold' : 'green'} disabled={busy} onClick={() => choose(d)} aria-label={`Pular ${DIVE_LABEL[d]}`}>
                {d === 0 ? '⬅ Esquerda' : d === 1 ? 'Meio' : 'Direita ➡'}
              </Button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
