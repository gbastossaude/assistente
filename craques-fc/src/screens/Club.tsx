import { COMPETITIONS } from '@/domain/championship.ts';
import { Link } from 'react-router';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Crest } from '@/components/Crest.tsx';
import { PlayerCard } from '@/components/PlayerCard.tsx';
import { ACHIEVEMENTS } from '@/domain/progression.ts';

export default function Club() {
  const { state } = useReadyGame();
  const { resolved, overall, chemistry } = useSquadInfo();
  const best = [...resolved.values()].sort((a, b) => b.overall - a.overall).slice(0, 3);
  const value = [...resolved.values()].reduce((acc, rc) => acc + rc.player.marketValue, 0);
  const s = state.stats;
  const cups = COMPETITIONS.map((c) => ({ c, n: (state.trophies ?? []).filter((t) => t.competitionId === c.id).length })).filter((x) => x.n > 0);
  const trophies = ACHIEVEMENTS.filter((a) => state.achievements[a.id]);
  return (
    <div className="space-y-4">
      <PageHeader title="Meu clube" subtitle={`Fundado em ${new Date(state.club.foundedAt).toLocaleDateString('pt-BR')}`} />
      <Panel className="flex flex-col items-center text-center">
        <Crest identity={state.club} size={130} />
        <h2 className="mt-2 font-display text-4xl font-extrabold uppercase">{state.club.name}</h2>
        <p className="text-sm text-graphite-300">Presidente e técnico: {state.profile.nickname}</p>
        <div className="mt-3 grid w-full grid-cols-3 gap-2">
          <div className="rounded-2xl bg-black/30 p-2">
            <p className="font-display text-2xl font-extrabold">{state.club.level}</p>
            <p className="text-[10px] font-bold uppercase text-graphite-300">Nível</p>
          </div>
          <div className="rounded-2xl bg-black/30 p-2">
            <p className="font-display text-2xl font-extrabold">{overall}</p>
            <p className="text-[10px] font-bold uppercase text-graphite-300">Overall</p>
          </div>
          <div className="rounded-2xl bg-black/30 p-2">
            <p className="font-display text-2xl font-extrabold">{chemistry}</p>
            <p className="text-[10px] font-bold uppercase text-graphite-300">Química</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-graphite-300">Valor do elenco: <b className="text-gold-300">{value.toLocaleString('pt-BR')} moedas</b></p>
      </Panel>

      <Panel>
        <SectionTitle right={<Link to="/estadio" className="text-sm font-bold text-gold-400">Melhorar ›</Link>}>Estádio</SectionTitle>
        <div className="flex items-center gap-3">
          <span className="text-5xl">🏟️</span>
          <div>
            <p className="font-display text-xl font-bold uppercase">{state.stadium.name}</p>
            <p className="text-sm text-graphite-300">
              Capacidade {state.stadium.capacity.toLocaleString('pt-BR')} · Nível {state.stadium.level}
            </p>
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionTitle>Campanha</SectionTitle>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ['Jogos', s.played],
            ['Vitórias', s.wins],
            ['Empates', s.draws],
            ['Derrotas', s.losses],
            ['Gols pró', s.goalsFor],
            ['Gols contra', s.goalsAgainst],
            ['Contratações', s.bought],
            ['Pacotes', s.packsOpened],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-black/30 p-2">
              <p className="font-display text-xl font-extrabold">{v}</p>
              <p className="text-[10px] font-bold uppercase text-graphite-300">{l}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <SectionTitle right={<Link to="/elenco" className="text-sm font-bold text-gold-400">Elenco ›</Link>}>Craques do time</SectionTitle>
        <div className="flex justify-around">
          {best.map((rc) => (
            <PlayerCard key={rc.card.id} player={rc.player} overall={rc.overall} level={rc.card.level} size="sm" />
          ))}
        </div>
      </Panel>

      <Panel>
        <SectionTitle right={<Link to="/missoes" className="text-sm font-bold text-gold-400">Conquistas ›</Link>}>Sala de troféus</SectionTitle>
        {cups.length > 0 && (
          <div className="mb-3 grid grid-cols-2 gap-2" data-testid="cups">
            {cups.map(({ c, n }) => (
              <Link key={c.id} to={`/campeonatos?c=${c.id}`} className="rounded-2xl bg-gold-500/20 p-3 text-center">
                <span className="block text-4xl">{c.icon}</span>
                <span className="block font-display font-bold uppercase leading-tight">{c.name}</span>
                <span className="text-xs text-gold-200">{n === 1 ? '1 taça' : `${n} taças`}</span>
              </Link>
            ))}
          </div>
        )}
        {trophies.length + cups.length === 0 ? (
          <p className="text-sm text-graphite-300">Nenhum troféu ainda. Vença partidas e complete desafios!</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {trophies.map((a) => (
              <span key={a.id} className="rounded-2xl bg-gold-500/15 px-3 py-2 text-sm font-bold text-gold-200">
                {a.icon} {a.title}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
