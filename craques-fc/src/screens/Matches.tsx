import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { PageHeader, Panel } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { listOpponents } from '@/domain/opponents.ts';
import { DIFFICULTY_LABEL, MATCH_REWARDS, WIN_PACK, type Difficulty } from '@/domain/economy.ts';
import { isLineupComplete } from '@/domain/squad.ts';
import { PACKS } from '@/domain/packs.ts';
import type { MatchMode } from '@/domain/types.ts';

const DIFF_STYLE: Record<Difficulty, string> = {
  facil: 'bg-pitch-500',
  medio: 'bg-sky-500',
  dificil: 'bg-orange-500',
  lenda: 'bg-purple-600',
};

export default function Matches() {
  const { state, catalog, run, busy } = useReadyGame();
  const { overall } = useSquadInfo();
  const navigate = useNavigate();
  const [mode, setMode] = useState<MatchMode>('auto');
  const opponents = useMemo(() => listOpponents(catalog), [catalog]);
  const complete = isLineupComplete(state.lineup);
  const groups: Difficulty[] = ['facil', 'medio', 'dificil', 'lenda'];

  async function play(opponentId: string) {
    const started = await run((b) => b.startMatch(opponentId, mode), { pick: () => null });
    if (started) navigate('/partidas/jogo', { state: started });
  }

  return (
    <div>
      <PageHeader title="Partidas" subtitle={`Seu time: overall ${overall} · ${state.lineup.formationId}`} />
      {!complete && (
        <Panel className="mb-4 border-red-500/50">
          <p className="text-sm">Sua escalação está incompleta. <Link to="/escalacao" className="font-bold text-gold-400 underline">Complete os 11 titulares</Link> para jogar.</p>
        </Panel>
      )}
      <Link to="/campeonatos" className="mb-3 block">
        <Panel className="flex items-center gap-3 border-gold-500/40">
          <span className="text-3xl" aria-hidden>🏆</span>
          <p className="flex-1 text-sm"><b className="font-display text-lg uppercase">Campeonatos</b><br />Dispute copas e ligas e ganhe taças.</p>
          <span className="font-display text-2xl text-gold-400" aria-hidden>›</span>
        </Panel>
      </Link>
      <Link to="/penaltis" className="mb-4 block">
        <Panel className="flex items-center gap-3 border-pitch-500/40">
          <span className="text-3xl" aria-hidden>🥅</span>
          <p className="flex-1 text-sm"><b className="font-display text-lg uppercase">Disputa de pênaltis</b><br />Bata e defenda contra um adversário.</p>
          <span className="font-display text-2xl text-gold-400" aria-hidden>›</span>
        </Panel>
      </Link>
      <Panel className="mb-4">
        <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Modo de jogo</p>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['auto', '⚡ Automático', 'Assista ao jogo e veja o resultado.'],
              ['interativo', '🎮 Interativo', 'Você dá as ordens: atacar, defender, substituir…'],
            ] as const
          ).map(([m, title, text]) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-2xl border-2 p-3 text-left ${mode === m ? 'border-gold-400 bg-gold-500/15' : 'border-white/10 bg-black/20'}`}>
              <p className="font-display text-lg font-bold uppercase">{title}</p>
              <p className="text-xs text-graphite-300">{text}</p>
            </button>
          ))}
        </div>
      </Panel>

      {groups.map((g) => {
        const list = opponents.filter((o) => o.difficulty === g);
        if (!list.length) return null;
        const pack = WIN_PACK[g];
        return (
          <section key={g} className="mb-5">
            <div className="mb-2 flex items-center gap-2">
              <span className={`rounded-full px-3 py-0.5 font-display text-sm font-extrabold uppercase ${DIFF_STYLE[g]}`}>{DIFFICULTY_LABEL[g]}</span>
              <span className="text-xs text-graphite-300">
                Vitória: <Coins value={MATCH_REWARDS[g].vitoria} size={12} /> {pack ? `+ ${PACKS[pack].name}` : ''}
              </span>
            </div>
            <ul className="space-y-2">
              {list.map((o) => (
                <li key={o.id} className="panel flex items-center gap-3 rounded-2xl p-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 font-display text-sm font-extrabold" style={{ background: o.kit[0], borderColor: o.kit[1], color: o.kit[1] }} aria-hidden="true">
                    {o.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold uppercase leading-tight">{o.name}</p>
                    <p className="text-xs text-graphite-300">
                      Overall {o.overall} · {o.formationId}
                    </p>
                  </div>
                  <Button size="sm" variant="green" disabled={!complete || busy} onClick={() => play(o.id)}>
                    Jogar
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="text-center text-[11px] text-graphite-500">Amistosos contra adversários fictícios.</p>
    </div>
  );
}
