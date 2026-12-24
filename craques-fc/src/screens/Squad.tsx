import { useMemo, useState } from 'react';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { PageHeader } from '@/components/ui/Panel.tsx';
import { PlayerCard } from '@/components/PlayerCard.tsx';
import { CardDetailSheet } from '@/components/CardDetailSheet.tsx';
import { POSITION_GROUP, GROUP_LABEL } from '@/domain/positions.ts';
import { ECONOMY } from '@/domain/economy.ts';
import type { PositionGroup } from '@/domain/types.ts';

type Sort = 'overall' | 'posicao' | 'nome' | 'nivel';
const GROUPS: (PositionGroup | 'ALL')[] = ['ALL', 'GK', 'DEF', 'MID', 'ATT'];
const ORDER: Record<PositionGroup, number> = { GK: 0, DEF: 1, MID: 2, ATT: 3 };

export default function Squad() {
  const { state } = useReadyGame();
  const { resolved, overall } = useSquadInfo();
  const [group, setGroup] = useState<PositionGroup | 'ALL'>('ALL');
  const [sort, setSort] = useState<Sort>('overall');
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const all = [...resolved.values()].filter((rc) => group === 'ALL' || POSITION_GROUP[rc.player.position] === group);
    return all.sort((a, b) => {
      if (sort === 'nome') return a.player.name.localeCompare(b.player.name);
      if (sort === 'nivel') return b.card.level - a.card.level || b.overall - a.overall;
      if (sort === 'posicao') return ORDER[POSITION_GROUP[a.player.position]] - ORDER[POSITION_GROUP[b.player.position]] || b.overall - a.overall;
      return b.overall - a.overall;
    });
  }, [resolved, group, sort]);

  const starters = new Set(state.lineup.starters);
  const bench = new Set(state.lineup.bench);

  return (
    <div>
      <PageHeader title="Meu elenco" subtitle={`${state.cards.length}/${ECONOMY.maxSquadSize} jogadores · overall do time ${overall}`} />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
        {GROUPS.map((g) => (
          <button key={g} type="button" onClick={() => setGroup(g)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${group === g ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
            {g === 'ALL' ? 'Todos' : GROUP_LABEL[g]}
          </button>
        ))}
      </div>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <span className="text-graphite-300">Ordenar por</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-white/15 bg-navy-900 px-2 py-1">
          <option value="overall">Overall</option>
          <option value="posicao">Posição</option>
          <option value="nivel">Nível</option>
          <option value="nome">Nome</option>
        </select>
      </label>
      <div className="grid grid-cols-3 justify-items-center gap-3 sm:grid-cols-4">
        {list.map((rc) => (
          <div key={rc.card.id} className="flex flex-col items-center gap-1">
            <PlayerCard player={rc.player} overall={rc.overall} level={rc.card.level} size="sm" onClick={() => setOpen(rc.card.id)} />
            <span className={`text-[10px] font-bold uppercase ${starters.has(rc.card.id) ? 'text-pitch-400' : bench.has(rc.card.id) ? 'text-sky-300' : 'text-graphite-500'}`}>
              {starters.has(rc.card.id) ? 'Titular' : bench.has(rc.card.id) ? 'Reserva' : 'Fora'}
              {state.lineup.captainId === rc.card.id ? ' · ©' : ''}
            </span>
          </div>
        ))}
      </div>
      <CardDetailSheet cardId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
