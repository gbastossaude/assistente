import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Sheet } from '@/components/ui/Sheet.tsx';
import { PlayerAvatar } from '@/components/PlayerAvatar.tsx';
import { PlayerCard, RARITY_FRAME } from '@/components/PlayerCard.tsx';
import { ComparePlayers } from '@/components/ComparePlayers.tsx';
import { FORMATIONS, autoLineup, computeChemistry, getFormation, resolveCards, teamOverall, validateLineup, type ResolvedCard } from '@/domain/squad.ts';
import { positionFit } from '@/domain/positions.ts';
import { ECONOMY } from '@/domain/economy.ts';
import type { Lineup } from '@/domain/types.ts';

type Loc = { kind: 'slot'; index: number } | { kind: 'bench'; index: number } | { kind: 'reserve'; cardId: string };

function at(l: Lineup, loc: Loc): string | null {
  if (loc.kind === 'slot') return l.starters[loc.index] ?? null;
  if (loc.kind === 'bench') return l.bench[loc.index] ?? null;
  return loc.cardId;
}

/** Troca o conteúdo de duas posições (titular, reserva ou fora da lista). */
export function swapLocations(l: Lineup, from: Loc, to: Loc): Lineup {
  const a = at(l, from);
  const b = at(l, to);
  const starters = [...l.starters];
  let bench = [...l.bench];
  const put = (loc: Loc, id: string | null) => {
    if (loc.kind === 'slot') starters[loc.index] = id;
    else if (loc.kind === 'bench') {
      if (id === null) bench[loc.index] = '';
      else if (loc.index >= bench.length) bench.push(id);
      else bench[loc.index] = id;
    }
    // 'reserve': quem vai para lá simplesmente sai da lista
  };
  put(from, b);
  put(to, a);
  bench = bench.filter((x) => x);
  if (bench.length > ECONOMY.maxBench) bench = bench.slice(0, ECONOMY.maxBench);
  const startersSet = new Set(starters);
  const keep = (id: string | null) => (id && startersSet.has(id) ? id : null);
  return { ...l, starters, bench, captainId: keep(l.captainId), penaltyTakerId: keep(l.penaltyTakerId), freeKickTakerId: keep(l.freeKickTakerId), cornerTakerId: keep(l.cornerTakerId) };
}

function locKey(loc: Loc) {
  return loc.kind === 'reserve' ? `reserve:${loc.cardId}` : `${loc.kind}:${loc.index}`;
}

function parseDrop(el: Element | null): Loc | null {
  const raw = el?.closest('[data-drop]')?.getAttribute('data-drop');
  if (!raw) return null;
  const [kind, v] = raw.split(':');
  if (kind === 'slot' || kind === 'bench') return { kind, index: Number(v) };
  if (kind === 'reserve') return { kind: 'reserve', cardId: v! };
  return null;
}

function dropTarget(point: { x: number; y: number }): Loc | null {
  for (const el of document.elementsFromPoint(point.x - window.scrollX, point.y - window.scrollY)) {
    const loc = parseDrop(el);
    if (loc) return loc;
  }
  return null;
}

function Token({ rc, loc, selected, onTap, onDrop, fit, chem, captain }: { rc?: ResolvedCard; loc: Loc; selected: boolean; onTap: () => void; onDrop: (to: Loc) => void; fit?: number; chem?: number; captain?: boolean }) {
  return (
    <motion.button
      type="button"
      data-drop={locKey(loc)}
      drag={!!rc}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.15, zIndex: 50 }}
      onDragEnd={(_e, info) => {
        const to = dropTarget(info.point);
        if (to && locKey(to) !== locKey(loc)) onDrop(to);
      }}
      onTap={onTap}
      aria-label={rc ? `${rc.player.name}, overall ${rc.overall}` : 'Posição vazia'}
      aria-pressed={selected}
      className={`relative flex w-[62px] touch-none flex-col items-center ${selected ? 'z-20' : 'z-10'}`}
    >
      {rc ? (
        <>
          <div className={`relative rounded-full bg-gradient-to-br p-[3px] ${RARITY_FRAME[rc.player.rarity]} ${selected ? 'ring-4 ring-gold-300' : ''}`}>
            <div className="overflow-hidden rounded-full bg-navy-900">
              <PlayerAvatar look={rc.player.look} size={42} />
            </div>
            <span className="absolute -left-2 -top-1 rounded-md bg-navy-950 px-1 font-display text-sm font-extrabold">{rc.overall}</span>
            {captain && <span className="absolute -right-2 -top-1 grid h-5 w-5 place-items-center rounded-full bg-gold-500 text-[10px] font-extrabold text-navy-950">C</span>}
            {chem !== undefined && <span className={`absolute -bottom-0.5 -right-1 h-3 w-3 rounded-full border border-navy-950 ${chem >= 8 ? 'bg-pitch-400' : chem >= 5 ? 'bg-yellow-400' : 'bg-red-500'}`} />}
          </div>
          <span className="mt-0.5 max-w-[62px] truncate rounded bg-black/55 px-1 text-[10px] font-bold">{rc.player.name.split(' ').slice(-1)[0]}</span>
          {fit !== undefined && fit < 1 && <span className="text-[9px] font-bold text-yellow-300">{rc.player.position}</span>}
        </>
      ) : (
        <div className={`grid h-12 w-12 place-items-center rounded-full border-2 border-dashed ${selected ? 'border-gold-300' : 'border-white/50'} bg-black/20 text-xl`}>+</div>
      )}
    </motion.button>
  );
}

export default function LineupScreen() {
  const { state, catalog, run, busy } = useReadyGame();
  const [draft, setDraft] = useState<Lineup>(state.lineup);
  const [selected, setSelected] = useState<Loc | null>(null);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [compare, setCompare] = useState<[string, string] | null>(null);
  const resolved = useMemo(() => resolveCards(state.cards, catalog), [state.cards, catalog]);
  const formation = getFormation(draft.formationId);
  const chem = useMemo(() => computeChemistry(draft, resolved), [draft, resolved]);
  const ovr = useMemo(() => teamOverall(draft, resolved), [draft, resolved]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.lineup);
  const inLineup = new Set([...draft.starters, ...draft.bench].filter(Boolean) as string[]);
  const reserves = [...resolved.values()].filter((rc) => !inLineup.has(rc.card.id)).sort((a, b) => b.overall - a.overall);
  const complete = draft.starters.every(Boolean);

  let validation: string | null = null;
  try {
    validateLineup(draft, state.cards);
    if (!complete) validation = 'Preencha as 11 posições.';
  } catch (e) {
    validation = e instanceof Error ? e.message : 'Escalação inválida';
  }

  const tap = (loc: Loc) => {
    if (!selected) return setSelected(loc);
    if (locKey(selected) === locKey(loc)) return setSelected(null);
    const a = at(draft, selected);
    const b = at(draft, loc);
    if (!a && !b) return setSelected(loc);
    setDraft(swapLocations(draft, selected, loc));
    setSelected(null);
  };
  const drop = (from: Loc, to: Loc) => {
    setDraft(swapLocations(draft, from, to));
    setSelected(null);
  };
  const selectedId = selected ? at(draft, selected) : null;
  const starterOptions = draft.starters.filter((x): x is string => !!x).map((id) => resolved.get(id)!).filter(Boolean);

  return (
    <div>
      <PageHeader
        title="Escalação"
        subtitle="Toque em dois jogadores para trocar, ou arraste."
        right={
          <div className="text-right">
            <p className="font-display text-3xl font-extrabold leading-none text-gold-400">{ovr}</p>
            <p className="text-[10px] font-bold uppercase text-graphite-300">Overall · Química {chem.total}</p>
          </div>
        }
      />
      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Formação">
        {FORMATIONS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={draft.formationId === f.id} onClick={() => setDraft({ ...draft, formationId: f.id })} className={`shrink-0 rounded-full px-3 py-1.5 font-display text-sm font-bold ${draft.formationId === f.id ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
            {f.name}
          </button>
        ))}
      </div>

      {/* Campo */}
      <div className="pitch relative mx-auto aspect-[68/100] w-full max-w-md overflow-hidden rounded-3xl border-4 border-white/20">
        <svg viewBox="0 0 68 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth="0.5">
            <rect x="2" y="2" width="64" height="96" />
            <line x1="2" y1="50" x2="66" y2="50" />
            <circle cx="34" cy="50" r="9" />
            <rect x="15" y="2" width="38" height="15" />
            <rect x="15" y="83" width="38" height="15" />
            <rect x="25" y="2" width="18" height="5" />
            <rect x="25" y="93" width="18" height="5" />
          </g>
        </svg>
        {formation.slots.map((slot, i) => {
          const id = draft.starters[i];
          const rc = id ? resolved.get(id) : undefined;
          return (
            <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${slot.x}%`, top: `${100 - slot.y}%` }}>
              <Token rc={rc} loc={{ kind: 'slot', index: i }} selected={selected?.kind === 'slot' && selected.index === i} onTap={() => tap({ kind: 'slot', index: i })} onDrop={(to) => drop({ kind: 'slot', index: i }, to)} fit={rc ? positionFit(rc.player.position, slot.role) : undefined} chem={chem.perSlot[i]} captain={!!id && draft.captainId === id} />
              <span className="mt-0.5 block text-center text-[9px] font-extrabold text-white/70">{slot.role}</span>
            </div>
          );
        })}
      </div>

      {/* Banco */}
      <Panel className="mt-4">
        <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">
          Banco de reservas ({draft.bench.length}/{ECONOMY.maxBench})
        </p>
        <div className="flex flex-wrap gap-2">
          {[...draft.bench, ...(draft.bench.length < ECONOMY.maxBench ? [null] : [])].map((id, i) => (
            <Token key={id ?? 'add'} rc={id ? resolved.get(id) : undefined} loc={{ kind: 'bench', index: i }} selected={selected?.kind === 'bench' && selected.index === i} onTap={() => tap({ kind: 'bench', index: i })} onDrop={(to) => drop({ kind: 'bench', index: i }, to)} />
          ))}
        </div>
      </Panel>

      {/* Fora da lista */}
      <Panel className="mt-3">
        <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Fora da lista ({reserves.length})</p>
        {reserves.length === 0 ? (
          <p className="text-sm text-graphite-300">Todos os jogadores estão relacionados.</p>
        ) : (
          <div className="flex flex-wrap gap-2" data-drop="reserve:__">
            {reserves.map((rc) => (
              <Token key={rc.card.id} rc={rc} loc={{ kind: 'reserve', cardId: rc.card.id }} selected={selected?.kind === 'reserve' && selected.cardId === rc.card.id} onTap={() => tap({ kind: 'reserve', cardId: rc.card.id })} onDrop={(to) => drop({ kind: 'reserve', cardId: rc.card.id }, to)} />
            ))}
          </div>
        )}
      </Panel>

      {selectedId && (
        <p className="mt-3 rounded-2xl bg-gold-500/15 p-2 text-center text-sm font-semibold text-gold-200">
          {resolved.get(selectedId)?.player.name} selecionado — toque em outro jogador ou posição para trocar.
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Button variant="navy" size="sm" onClick={() => setDraft(autoLineup(draft.formationId, state.cards, catalog))}>
          Automático
        </Button>
        <Button variant="navy" size="sm" onClick={() => setRolesOpen(true)}>
          Capitão e cobradores
        </Button>
        <Button
          variant="navy"
          size="sm"
          disabled={!selectedId}
          onClick={() => {
            const top = starterOptions.filter((x) => x.card.id !== selectedId).sort((a, b) => b.overall - a.overall)[0];
            if (selectedId && top) setCompare([selectedId, top.card.id]);
          }}
        >
          Comparar
        </Button>
      </div>

      <div className={`${dirty ? 'sticky bottom-24 z-20' : ''} mt-4`}>
        {validation && dirty && <p className="mb-2 text-center text-sm font-semibold text-red-300">{validation}</p>}
        <Button
          variant="green"
          className="w-full"
          disabled={!dirty || !!validation || busy}
          onClick={async () => {
            const r = await run((b) => b.saveLineup(draft), { success: 'Escalação salva!' });
            if (r) setDraft(r.lineup);
          }}
        >
          {dirty ? 'Salvar escalação' : 'Escalação salva ✓'}
        </Button>
      </div>

      <Sheet open={rolesOpen} onClose={() => setRolesOpen(false)} title="Funções">
        <div className="space-y-3">
          {(
            [
              ['captainId', '© Capitão (dá +2% ao time)'],
              ['penaltyTakerId', '🎯 Pênaltis'],
              ['freeKickTakerId', '🌀 Faltas'],
              ['cornerTakerId', '🚩 Escanteios'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block text-sm font-semibold">
              {label}
              <select value={draft[key] ?? ''} onChange={(e) => setDraft({ ...draft, [key]: e.target.value || null })} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2">
                <option value="">— escolher —</option>
                {starterOptions.map((rc) => (
                  <option key={rc.card.id} value={rc.card.id}>
                    {rc.player.name} ({rc.player.position} {rc.overall})
                  </option>
                ))}
              </select>
            </label>
          ))}
          <Button className="w-full" onClick={() => setRolesOpen(false)}>
            Pronto
          </Button>
        </div>
      </Sheet>

      <Sheet open={!!compare} onClose={() => setCompare(null)} title="Comparar">
        {compare && resolved.get(compare[0]) && (
          <div className="space-y-3">
            <ComparePlayers a={resolved.get(compare[0])!.player} b={resolved.get(compare[1])!.player} overallA={resolved.get(compare[0])!.overall} overallB={resolved.get(compare[1])!.overall} />
            <p className="text-center text-xs text-graphite-300">Comparar com:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {[...resolved.values()]
                .filter((x) => x.card.id !== compare[0])
                .sort((a, b) => b.overall - a.overall)
                .slice(0, 12)
                .map((x) => (
                  <PlayerCard key={x.card.id} player={x.player} overall={x.overall} size="xs" selected={x.card.id === compare[1]} onClick={() => setCompare([compare[0], x.card.id])} />
                ))}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
