import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo, newRequestId } from '@/hooks/useDerived.ts';
import { PageHeader, EmptyState } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { Sheet } from '@/components/ui/Sheet.tsx';
import { PlayerCard, flagOf, nationName } from '@/components/PlayerCard.tsx';
import { AttributeBars } from '@/components/AttributeBars.tsx';
import { ComparePlayers } from '@/components/ComparePlayers.tsx';
import { POSITIONS, POSITION_LABEL, POSITION_GROUP } from '@/domain/positions.ts';
import { RARITY_LABEL, RARITY_ORDER } from '@/domain/rarity.ts';
import { ECONOMY } from '@/domain/economy.ts';
import { FAMOUS_IDS } from '@/domain/catalog/index.ts';
import { cardSellPrice } from '@/domain/game.ts';
import type { CatalogPlayer, Position, Rarity } from '@/domain/types.ts';

type Tab = 'comprar' | 'vender';
type Sort = 'overall' | 'preco-asc' | 'preco-desc' | 'nome';
const PAGE = 24;

export default function Market() {
  const { state, catalog, run, busy } = useReadyGame();
  const { resolved } = useSquadInfo();
  const [tab, setTab] = useState<Tab>('comprar');
  const [q, setQ] = useState('');
  const [pos, setPos] = useState<Position | ''>('');
  const [club, setClub] = useState('');
  const [nation, setNation] = useState('');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [minOvr, setMinOvr] = useState(65);
  const [maxOvr, setMaxOvr] = useState(99);
  const [affordable, setAffordable] = useState(false);
  const [sort, setSort] = useState<Sort>('overall');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<CatalogPlayer | null>(null);
  const [comparing, setComparing] = useState<string | null>(null);
  const [sellId, setSellId] = useState<string | null>(null);

  const owned = useMemo(() => new Set(state.cards.map((c) => c.playerId)), [state.cards]);
  const market = catalog.market;
  const clubs = useMemo(() => [...new Set(market.map((p) => p.club))].sort(), [market]);
  const nations = useMemo(() => [...new Set(market.map((p) => p.nationality))].sort((a, b) => nationName(a).localeCompare(nationName(b))), [market]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const list = market.filter((p) => {
      if (term && !p.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(term)) return false;
      if (pos && p.position !== pos) return false;
      if (club && p.club !== club) return false;
      if (nation && p.nationality !== nation) return false;
      if (rarity && p.rarity !== rarity) return false;
      if (p.overall < minOvr || p.overall > maxOvr) return false;
      if (affordable && p.marketValue > state.wallet.balance) return false;
      return true;
    });
    return list.sort((a, b) =>
      sort === 'nome' ? a.name.localeCompare(b.name) : sort === 'preco-asc' ? a.marketValue - b.marketValue : sort === 'preco-desc' ? b.marketValue - a.marketValue : b.overall - a.overall || a.marketValue - b.marketValue,
    );
  }, [market, q, pos, club, nation, rarity, minOvr, maxOvr, affordable, sort, state.wallet.balance]);

  const famous = useMemo(() => FAMOUS_IDS.map((id) => catalog.get(id)).filter((p): p is CatalogPlayer => !!p), [catalog]);
  const filtering = !!(q.trim() || pos || club || nation || rarity || affordable || minOvr !== 65 || maxOvr !== 99);

  const full = state.cards.length >= ECONOMY.maxSquadSize;
  const clearFilters = () => {
    setQ('');
    setPos('');
    setClub('');
    setNation('');
    setRarity('');
    setMinOvr(65);
    setMaxOvr(99);
    setAffordable(false);
  };

  // melhor jogador do meu elenco no mesmo setor (para comparar)
  const myBestSameGroup = (p: CatalogPlayer) =>
    [...resolved.values()].filter((rc) => POSITION_GROUP[rc.player.position] === POSITION_GROUP[p.position]).sort((a, b) => b.overall - a.overall)[0];

  const sellable = [...resolved.values()].sort((a, b) => b.overall - a.overall);
  const sellRc = sellId ? resolved.get(sellId) : undefined;

  return (
    <div>
      <PageHeader title="Mercado" subtitle="Valores fictícios em moedas do jogo" right={<span className="rounded-full bg-black/40 px-3 py-1 text-gold-300"><Coins value={state.wallet.balance} /></span>} />
      <div className="mb-4 grid grid-cols-2 rounded-2xl bg-black/30 p-1">
        {(['comprar', 'vender'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-xl py-2 font-display text-lg font-bold uppercase ${tab === t ? 'bg-gold-500 text-navy-950' : ''}`}>
            {t === 'comprar' ? 'Contratar' : 'Vender'}
          </button>
        ))}
      </div>

      {tab === 'comprar' && (
        <>
          <div className="panel mb-4 space-y-2 rounded-3xl p-3">
            <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="🔎 Buscar jogador pelo nome" aria-label="Buscar jogador pelo nome" className="w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
            <div className="grid grid-cols-2 gap-2 text-sm">
              <select aria-label="Posição" value={pos} onChange={(e) => setPos(e.target.value as Position | '')} className="rounded-xl border border-white/15 bg-navy-950 px-2 py-2">
                <option value="">Todas as posições</option>
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {POSITION_LABEL[p]}
                  </option>
                ))}
              </select>
              <select aria-label="Raridade" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')} className="rounded-xl border border-white/15 bg-navy-950 px-2 py-2">
                <option value="">Todas as raridades</option>
                {RARITY_ORDER.map((r) => (
                  <option key={r} value={r}>
                    {RARITY_LABEL[r]}
                  </option>
                ))}
              </select>
              <select aria-label="Clube" value={club} onChange={(e) => setClub(e.target.value)} className="rounded-xl border border-white/15 bg-navy-950 px-2 py-2">
                <option value="">Todos os clubes</option>
                {clubs.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select aria-label="Nacionalidade" value={nation} onChange={(e) => setNation(e.target.value)} className="rounded-xl border border-white/15 bg-navy-950 px-2 py-2">
                <option value="">Todas as seleções</option>
                {nations.map((n) => (
                  <option key={n} value={n}>
                    {flagOf(n)} {nationName(n)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-graphite-300">Overall</span>
              <input type="number" aria-label="Overall mínimo" min={40} max={99} value={minOvr} onChange={(e) => setMinOvr(Number(e.target.value) || 0)} className="w-16 rounded-lg border border-white/15 bg-navy-950 px-2 py-1" />
              <span>até</span>
              <input type="number" aria-label="Overall máximo" min={40} max={99} value={maxOvr} onChange={(e) => setMaxOvr(Number(e.target.value) || 99)} className="w-16 rounded-lg border border-white/15 bg-navy-950 px-2 py-1" />
              <label className="ml-auto flex items-center gap-1">
                <input type="checkbox" checked={affordable} onChange={(e) => setAffordable(e.target.checked)} className="h-4 w-4 accent-[#d4af37]" /> Posso pagar
              </label>
            </div>
            <div className="flex items-center justify-between text-sm">
              <select aria-label="Ordenar" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-white/15 bg-navy-950 px-2 py-1">
                <option value="overall">Maior overall</option>
                <option value="preco-asc">Mais baratos</option>
                <option value="preco-desc">Mais caros</option>
                <option value="nome">Nome</option>
              </select>
              <span className="text-graphite-300">{results.length} jogadores</span>
              <button type="button" onClick={clearFilters} className="font-bold text-gold-400">
                Limpar
              </button>
            </div>
          </div>

          {!filtering && (
            <section className="mb-4" aria-label="Craques famosos" data-testid="famous">
              <h2 className="mb-2 font-display text-xl font-extrabold uppercase text-gold-400">⭐ Craques famosos</h2>
              <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
                {famous.map((p) => (
                  <li key={p.id} className="flex shrink-0 flex-col items-center gap-1">
                    <PlayerCard player={p} size="sm" badge={owned.has(p.id) ? 'NO ELENCO' : undefined} onClick={() => setOpen(p)} />
                    <span className="text-sm text-gold-300">
                      <Coins value={p.marketValue} size={14} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-graphite-300">
                Faltam moedas? No <Link to="/quiz" className="font-bold text-gold-400 underline">quiz Desafio</Link> cada rodada vencida dá um jogador Lendário.
              </p>
            </section>
          )}

          {results.length === 0 ? (
            <EmptyState icon="🔍" title="Ninguém encontrado" text="Tente mudar os filtros." />
          ) : (
            <ul className="space-y-2">
              {results.slice(0, limit).map((p) => {
                const mine = owned.has(p.id);
                const canPay = state.wallet.balance >= p.marketValue;
                return (
                  <li key={p.id} className="panel flex items-center gap-3 rounded-2xl p-2">
                    <PlayerCard player={p} size="xs" onClick={() => setOpen(p)} />
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(p)}>
                      <p className="truncate font-display text-lg font-bold uppercase leading-tight">{p.name}</p>
                      <p className="truncate text-xs text-graphite-300">
                        {POSITION_LABEL[p.position]} · {flagOf(p.nationality)} {p.club}
                      </p>
                      <p className="text-sm text-gold-300">
                        <Coins value={p.marketValue} size={15} />
                      </p>
                    </button>
                    {mine ? (
                      <span className="rounded-full bg-pitch-500/20 px-2 py-1 text-xs font-bold text-pitch-400">No elenco</span>
                    ) : (
                      <Button size="sm" variant={canPay ? 'gold' : 'ghost'} disabled={!canPay || full} onClick={() => setOpen(p)}>
                        {canPay ? 'Ver' : 'Sem saldo'}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {results.length > limit && (
            <Button variant="navy" className="mt-3 w-full" onClick={() => setLimit((l) => l + PAGE)}>
              Ver mais jogadores
            </Button>
          )}
        </>
      )}

      {tab === 'vender' && (
        <div className="space-y-2">
          <p className="text-sm text-graphite-300">Venda por {Math.round(ECONOMY.sellRate * 100)}% do valor de mercado (+3% por nível). Titulares precisam sair do time antes.</p>
          {sellable.map((rc) => {
            const starter = state.lineup.starters.includes(rc.card.id);
            return (
              <div key={rc.card.id} className="panel flex items-center gap-3 rounded-2xl p-2">
                <PlayerCard player={rc.player} overall={rc.overall} level={rc.card.level} size="xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-bold uppercase">{rc.player.name}</p>
                  <p className="text-sm text-gold-300">
                    <Coins value={cardSellPrice(rc.card, { catalog })} size={15} />
                  </p>
                </div>
                <Button size="sm" variant={starter ? 'ghost' : 'danger'} disabled={starter} onClick={() => setSellId(rc.card.id)}>
                  {starter ? 'Titular' : 'Vender'}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* Detalhes / contratação */}
      <Sheet open={!!open} onClose={() => { setOpen(null); setComparing(null); }} title={comparing ? 'Comparar' : 'Contratação'}>
        {open && !comparing && (
          <div className="space-y-4">
            <div className="flex gap-4">
              <PlayerCard player={open} size="md" />
              <div className="space-y-1 text-sm">
                <p className="font-display text-xl font-bold uppercase leading-none">{open.name}</p>
                <p>{POSITION_LABEL[open.position]}</p>
                <p>
                  {flagOf(open.nationality)} {nationName(open.nationality)}
                </p>
                <p className="text-graphite-300">{open.club}</p>
                <p>
                  {open.category === 'historico' ? 'Lenda do futebol' : `${open.source === 'real' ? '~' : ''}${open.age} anos`} · potencial {open.potential}
                </p>
                <p className="text-xs text-graphite-500">
                  {open.source === 'real' ? `Jogador real · ilustração do jogo · atributos estimados, não oficiais${open.league.includes('referência') ? ' · elenco de referência 2025/26, pode ter mudado' : ''}` : 'Jogador fictício (dados de demonstração)'}
                </p>
              </div>
            </div>
            <AttributeBars attributes={open.attributes} />
            <div className="rounded-2xl bg-black/30 p-3 text-sm">
              <div className="flex justify-between">
                <span>Preço</span>
                <Coins value={open.marketValue} className="text-gold-300" />
              </div>
              <div className="flex justify-between">
                <span>Seu saldo</span>
                <Coins value={state.wallet.balance} />
              </div>
              <div className="flex justify-between border-t border-white/10 pt-1 font-bold">
                <span>Depois da compra</span>
                <span className={state.wallet.balance - open.marketValue < 0 ? 'text-red-400' : 'text-pitch-400'}>
                  <Coins value={state.wallet.balance - open.marketValue} />
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              {myBestSameGroup(open) && (
                <Button variant="navy" className="flex-1" onClick={() => setComparing(myBestSameGroup(open)!.card.id)}>
                  Comparar
                </Button>
              )}
              {owned.has(open.id) ? (
                <Button variant="ghost" className="flex-1" disabled>
                  Já é seu
                </Button>
              ) : (
                <Button
                  variant="green"
                  className="flex-1"
                  disabled={busy || full || state.wallet.balance < open.marketValue}
                  onClick={async () => {
                    const r = await run((b) => b.buy(open.id, newRequestId()), { success: `${open.name} contratado!` });
                    if (r) setOpen(null);
                  }}
                >
                  {full ? 'Elenco cheio' : state.wallet.balance < open.marketValue ? 'Sem saldo' : 'Contratar'}
                </Button>
              )}
            </div>
          </div>
        )}
        {open && comparing && resolved.get(comparing) && (
          <div className="space-y-3">
            <ComparePlayers a={open} b={resolved.get(comparing)!.player} overallB={resolved.get(comparing)!.overall} />
            <Button variant="ghost" className="w-full" onClick={() => setComparing(null)}>
              Voltar
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!sellRc} onClose={() => setSellId(null)} title="Vender jogador">
        {sellRc && (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <PlayerCard player={sellRc.player} overall={sellRc.overall} level={sellRc.card.level} size="sm" />
            </div>
            <p className="text-lg">
              Vender <b>{sellRc.player.name}</b> por <Coins value={cardSellPrice(sellRc.card, { catalog })} className="text-gold-300" />?
            </p>
            {state.cards.length - 1 < ECONOMY.minSquadSize && <p className="text-sm text-red-300">O elenco precisa ter pelo menos {ECONOMY.minSquadSize} jogadores.</p>}
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setSellId(null)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                disabled={busy || state.cards.length - 1 < ECONOMY.minSquadSize}
                onClick={async () => {
                  const r = await run((b) => b.sell(sellRc.card.id, newRequestId()), { success: 'Venda concluída!' });
                  if (r) setSellId(null);
                }}
              >
                Confirmar
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
