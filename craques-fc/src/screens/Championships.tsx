import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { COMPETITIONS, ME, VENUE_LABEL, awaitingPenalties, fixtureVenue, getCompetition, leagueTable, myFixture, positionLabel, roundName, totalRounds, winnerOf, type Competition } from '@/domain/championship.ts';
import { championshipOpponent } from '@/domain/game.ts';
import { listOpponents, type Opponent } from '@/domain/opponents.ts';
import { DIFFICULTY_LABEL } from '@/domain/economy.ts';
import { rewardText } from '@/domain/packs.ts';
import { isLineupComplete } from '@/domain/squad.ts';
import type { ChampFixture, Championship, MatchMode } from '@/domain/types.ts';

function useTeams() {
  const { state, catalog } = useReadyGame();
  return useMemo(() => {
    const map = new Map<string, Opponent>(listOpponents(catalog).map((o) => [o.id, o]));
    return { map, name: (id: string) => (id === ME ? state.club.name : (map.get(id)?.name ?? id)) };
  }, [catalog, state.club.name]);
}

function Prizes({ c }: { c: Competition }) {
  const label = { 1: '🥇 Campeão', 2: '🥈 Vice', 3: c.format === 'liga' ? '🥉 3º lugar' : '🥉 Semifinalista' } as const;
  return (
    <ul className="space-y-1 text-xs">
      {([1, 2, 3] as const).map((p) => c.prizes[p] && (
        <li key={p} className="flex justify-between gap-2">
          <span className="font-bold">{label[p]}</span>
          <span className="text-right text-gold-300">{rewardText(c.prizes[p])}</span>
        </li>
      ))}
    </ul>
  );
}

function Score({ f, name }: { f: ChampFixture; name: (id: string) => string }) {
  const win = winnerOf(f);
  const side = (id: string) => `min-w-0 flex-1 truncate ${id === ME ? 'text-gold-300' : ''} ${win === id ? 'font-extrabold' : win ? 'text-graphite-400' : ''}`;
  return (
    <li className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm ${f.home === ME || f.away === ME ? 'bg-gold-500/15' : 'bg-black/25'}`}>
      <span className={side(f.home)}>{name(f.home)}</span>
      <span className="shrink-0 text-center font-display text-lg font-bold tabular-nums">
        {f.hg === null ? 'x' : `${f.hg} x ${f.ag}`}
        {f.pens && <span className="block text-[10px] leading-none text-graphite-300">pên. {f.pens[0]}-{f.pens[1]}</span>}
      </span>
      <span className={`${side(f.away)} text-right`}>{name(f.away)}</span>
    </li>
  );
}

function Table({ ch, name }: { ch: Championship; name: (id: string) => string }) {
  return (
    <table className="w-full text-center text-sm tabular-nums" data-testid="league-table">
      <thead>
        <tr className="text-xs text-graphite-300">
          <th className="w-6">#</th>
          <th className="text-left">Time</th>
          <th title="Pontos">P</th>
          <th title="Jogos">J</th>
          <th title="Vitórias">V</th>
          <th title="Saldo de gols">SG</th>
        </tr>
      </thead>
      <tbody>
        {leagueTable(ch).map((r, i) => (
          <tr key={r.team} className={`border-t border-white/5 ${r.team === ME ? 'bg-gold-500/15 font-bold text-gold-200' : ''}`}>
            <td className="py-1.5">{i + 1}</td>
            <td className="max-w-0 truncate text-left">{name(r.team)}</td>
            <td className="w-9 font-bold">{r.points}</td>
            <td className="w-8">{r.played}</td>
            <td className="w-8">{r.wins}</td>
            <td className="w-9">{r.gf - r.ga > 0 ? `+${r.gf - r.ga}` : r.gf - r.ga}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Detail({ c }: { c: Competition }) {
  const { state, run, busy } = useReadyGame();
  const navigate = useNavigate();
  const { map, name } = useTeams();
  const [mode, setMode] = useState<MatchMode>('auto');
  const ch = state.championships?.[c.id];
  const complete = isLineupComplete(state.lineup);
  const f = ch && myFixture(ch);
  const opp = ch ? map.get(championshipOpponent(ch) ?? '') : undefined;
  const pens = !!ch && awaitingPenalties(c, ch);
  const rounds = ch ? Array.from({ length: totalRounds(c) }, (_, i) => i + 1).filter((r) => ch.fixtures.some((x) => x.round === r && (c.format === 'mata-mata' || x.hg !== null || r === ch.round))) : [];

  async function play() {
    const started = await run((b) => b.startChampionshipMatch(c.id, mode), { pick: () => null });
    if (started) navigate('/partidas/jogo', { state: started });
  }

  return (
    <div className="space-y-4">
      <Link to="/campeonatos" className="text-sm font-bold text-gold-400">‹ Campeonatos</Link>
      <PageHeader title={c.name} subtitle={ch ? `${ch.edition}ª edição · ${ch.finished ? 'encerrada' : roundName(c, ch.round)}` : c.description} right={<span className="text-5xl" aria-hidden="true">{c.icon}</span>} />

      {(!ch || ch.finished) && (
        <Panel className={ch?.position === 1 ? 'border-gold-400/60' : ''}>
          {ch?.finished && (
            <div className="mb-3 text-center" data-testid="champ-final">
              <p className="font-display text-3xl font-extrabold uppercase">
                {ch.position === 1 ? '🏆 ' : ''}
                <span className="text-gold-gradient">{positionLabel(c, ch.position!)}{ch.position === 1 ? '!' : ''}</span>
              </p>
              {ch.position !== 1 && <p className="text-sm text-graphite-300">Campeão: {name(ch.champion!)}</p>}
            </div>
          )}
          <Prizes c={c} />
          <Button size="lg" variant="green" className="mt-4 w-full" disabled={busy} onClick={() => run((b) => b.startChampionship(c.id), { success: `Inscrição feita: ${c.name}!` })} data-testid="champ-start">
            {ch ? 'Jogar nova edição' : 'Entrar no campeonato'}
          </Button>
        </Panel>
      )}

      {ch && f && opp && (
        <Panel className="border-gold-500/40">
          <p className="text-center text-xs font-bold uppercase tracking-widest text-gold-300">
            {roundName(c, ch.round)} · {VENUE_LABEL[fixtureVenue(c, f)]}
          </p>
          <div className="my-3 flex items-center justify-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 font-display font-extrabold" style={{ background: opp.kit[0], borderColor: opp.kit[1], color: opp.kit[1] }} aria-hidden="true">
              {opp.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <p className="font-display text-2xl font-extrabold uppercase leading-none">{opp.name}</p>
              <p className="text-xs text-graphite-300">
                Overall {opp.overall} · {DIFFICULTY_LABEL[opp.difficulty]}
              </p>
            </div>
          </div>
          {pens ? (
            <>
              <p className="mb-2 text-center text-sm">
                Empate em {f.hg} x {f.ag}. A vaga vai ser decidida nos pênaltis!
              </p>
              <Button size="lg" variant="green" className="w-full" onClick={() => navigate('/penaltis')}>
                🥅 Bater os pênaltis
              </Button>
            </>
          ) : (
            <>
              <div className="mb-3 grid grid-cols-2 gap-2">
                {(
                  [
                    ['auto', '⚡ Automático'],
                    ['interativo', '🎮 Interativo'],
                  ] as const
                ).map(([m, title]) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-xl border-2 py-2 font-display font-bold uppercase ${mode === m ? 'border-gold-400 bg-gold-500/15' : 'border-white/10 bg-black/20'}`}>
                    {title}
                  </button>
                ))}
              </div>
              <Button size="lg" variant="green" className="w-full" disabled={busy || !complete} onClick={play} data-testid="champ-play">
                ⚽ Jogar
              </Button>
              {!complete && (
                <p className="mt-2 text-center text-sm">
                  <Link to="/escalacao" className="font-bold text-gold-400 underline">Complete os 11 titulares</Link> para jogar.
                </p>
              )}
            </>
          )}
        </Panel>
      )}

      {ch && c.format === 'liga' && (
        <Panel>
          <SectionTitle>Classificação</SectionTitle>
          <Table ch={ch} name={name} />
        </Panel>
      )}

      {ch &&
        [...rounds].reverse().map((r) => (
          <Panel key={r}>
            <SectionTitle>{roundName(c, r)}</SectionTitle>
            <ul className="space-y-1.5">
              {ch.fixtures.filter((x) => x.round === r).map((x) => (
                <Score key={`${x.home}-${x.away}`} f={x} name={name} />
              ))}
            </ul>
          </Panel>
        ))}
    </div>
  );
}

export default function Championships() {
  const { state } = useReadyGame();
  const [params] = useSearchParams();
  const selected = getCompetition(params.get('c') ?? '');
  if (selected) return <Detail key={selected.id} c={selected} />;
  const trophies = state.trophies ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Campeonatos" subtitle="Todos liberados. Escolha e jogue!" />
      <ul className="space-y-3">
        {COMPETITIONS.map((c) => {
          const ch = state.championships?.[c.id];
          const cups = trophies.filter((t) => t.competitionId === c.id).length;
          return (
            <li key={c.id}>
              <Link to={`/campeonatos?c=${c.id}`} className="block" data-testid={`champ-${c.id}`}>
                <Panel className="flex items-center gap-3">
                  <span className="text-5xl" aria-hidden="true">{c.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl font-extrabold uppercase leading-none">{c.name}</p>
                    <p className="mt-1 text-xs text-graphite-300">{c.description}</p>
                    <p className="mt-1 text-xs font-bold text-gold-300">🥇 {rewardText(c.prizes[1]!)}</p>
                    {ch && !ch.finished && <p className="mt-1 text-xs font-bold text-pitch-400">▶ Em andamento: {roundName(c, ch.round)}</p>}
                    {cups > 0 && <p className="mt-1 text-xs font-bold">🏆 {cups} {cups === 1 ? 'taça' : 'taças'}</p>}
                  </div>
                  <span className="font-display text-3xl text-gold-400" aria-hidden="true">›</span>
                </Panel>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[11px] text-graphite-500">Campeonatos e adversários fictícios. Dá para jogar mais de um ao mesmo tempo; o progresso de cada um fica salvo.</p>
    </div>
  );
}
