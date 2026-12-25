import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useReadyGame } from '@/store/game-store.tsx';
import { useCollections } from '@/hooks/useDerived.ts';
import { PageHeader, Panel, EmptyState } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { PlayerCard, flagOf, nationName } from '@/components/PlayerCard.tsx';
import { PackArt } from '@/components/PackArt.tsx';
import { PackOpening } from '@/components/PackOpening.tsx';
import { PACKS } from '@/domain/packs.ts';
import { RARITY_LABEL, RARITY_ORDER } from '@/domain/rarity.ts';
import { ECONOMY } from '@/domain/economy.ts';
import { newRequestId } from '@/hooks/useDerived.ts';
import { Sheet } from '@/components/ui/Sheet.tsx';
import type { CatalogPlayer, OpenedPack, PackType } from '@/domain/types.ts';
import type { Reward } from '@/domain/progression.ts';

type Tab = 'colecoes' | 'selecoes' | 'pacotes' | 'repetidas' | 'lendas';
const TABS: { id: Tab; label: string }[] = [
  { id: 'colecoes', label: 'Coleções' },
  { id: 'lendas', label: 'Lendas' },
  { id: 'selecoes', label: 'Seleções' },
  { id: 'pacotes', label: 'Pacotes' },
  { id: 'repetidas', label: 'Repetidas' },
];

function rewardText(r: Reward) {
  return [r.coins ? `${r.coins.toLocaleString('pt-BR')} moedas` : '', r.pack ? PACKS[r.pack].name : ''].filter(Boolean).join(' + ');
}

function Sticker({ player, have, number }: { player: CatalogPlayer; have: boolean; number: number }) {
  if (have) return <PlayerCard player={player} size="xs" />;
  return (
    <div className="flex h-[96px] w-[68px] flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-white/15 bg-black/30 text-graphite-500" aria-label={`Figurinha ${number}: ${player.name}, não coletada`}>
      <span className="font-display text-[10px] font-bold">#{number}</span>
      <span className="text-xl leading-tight">?</span>
      <span className="line-clamp-2 w-full break-words px-1 text-center text-[9px] font-bold leading-tight text-graphite-300">{player.name}</span>
    </div>
  );
}

export default function Album() {
  const { state, catalog, run, busy } = useReadyGame();
  const collections = useCollections();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('aba') as Tab) || 'colecoes';
  const [expanded, setExpanded] = useState<string | null>(null);
  const [opened, setOpened] = useState<OpenedPack | null>(null);
  const [buying, setBuying] = useState<PackType | null>(null);
  const buyDef = buying ? PACKS[buying] : null;
  const balance = state.wallet.balance;
  const numbers = useMemo(() => new Map(catalog.collectible.map((p, i) => [p.id, i + 1])), [catalog]);
  const have = (id: string) => !!state.album[id];
  const total = catalog.collectible.length;
  const count = Object.keys(state.album).filter((id) => catalog.get(id)?.category !== 'academia').length;

  const byNation = useMemo(() => {
    const m = new Map<string, CatalogPlayer[]>();
    for (const p of catalog.collectible) m.set(p.nationality, [...(m.get(p.nationality) ?? []), p]);
    return [...m.entries()].sort((a, b) => nationName(a[0]).localeCompare(nationName(b[0])));
  }, [catalog]);

  const duplicates = Object.entries(state.album)
    .filter(([, e]) => e.duplicates > 0)
    .map(([id, e]) => ({ player: catalog.get(id), entry: e }))
    .filter((x): x is { player: CatalogPlayer; entry: (typeof state.album)[string] } => !!x.player);

  return (
    <div>
      <PageHeader title="Álbum" subtitle={`${count} de ${total} figurinhas · ${Math.round((count / total) * 100)}% completo`} />
      <div className="mb-4 h-3 overflow-hidden rounded-full bg-black/40">
        <div className="h-full bg-gradient-to-r from-pitch-400 to-gold-400" style={{ width: `${(count / total) * 100}%` }} />
      </div>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setParams({ aba: t.id })} className={`shrink-0 rounded-full px-4 py-1.5 font-display font-bold uppercase ${tab === t.id ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
            {t.label}
            {t.id === 'pacotes' && state.packs.length > 0 && <span className="ml-1 rounded-full bg-red-500 px-1.5 text-xs text-white">{state.packs.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'lendas' && (
        <Panel className="mb-3 p-3">
          <p className="font-display text-lg font-extrabold uppercase text-gold-400">🏆 Lendas do futebol</p>
          <p className="mt-1 text-xs text-graphite-300">
            Toque em uma coleção para ver quem falta. As lendas Épicas saem no Pacote Ouro e no quiz Difícil; as Lendárias, como Pelé, Zico e Maradona, no quiz Desafio e na carta da sorte dos pacotes Ouro e Lendário. Elas não são vendidas no Mercado.
          </p>
        </Panel>
      )}

      {(tab === 'colecoes' || tab === 'lendas') && (
        <div className="space-y-2">
          {(tab === 'lendas' ? collections.filter((c) => c.id.startsWith('col-lendas')) : collections).map((c) => {
            const got = c.playerIds.filter(have).length;
            const done = got === c.playerIds.length;
            const claimed = state.collectionsClaimed.includes(c.id);
            const isOpen = expanded === c.id;
            return (
              <Panel key={c.id} className="p-3">
                <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setExpanded(isOpen ? null : c.id)} aria-expanded={isOpen}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold uppercase">{c.title}</p>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                      <div className={`h-full ${done ? 'bg-gold-400' : 'bg-pitch-400'}`} style={{ width: `${(got / c.playerIds.length) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-graphite-300">Prêmio: {rewardText(c.reward)}</p>
                  </div>
                  <span className="font-display text-lg font-bold">
                    {got}/{c.playerIds.length}
                  </span>
                  <span aria-hidden="true">{isOpen ? '▲' : '▼'}</span>
                </button>
                {done && !claimed && (
                  <Button className="mt-2 w-full" size="sm" disabled={busy} onClick={() => run((b) => b.claimCollection(c.id), { success: 'Prêmio da coleção resgatado!' })}>
                    Resgatar prêmio
                  </Button>
                )}
                {claimed && <p className="mt-2 text-center text-xs font-bold text-pitch-400">✓ Prêmio resgatado</p>}
                {isOpen && (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {c.playerIds.map((id) => (
                      <Sticker key={id} player={catalog.require(id)} have={have(id)} number={numbers.get(id) ?? 0} />
                    ))}
                  </div>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {tab === 'selecoes' && (
        <div className="space-y-2">
          {byNation.map(([code, players]) => {
            const got = players.filter((p) => have(p.id)).length;
            const isOpen = expanded === `n-${code}`;
            return (
              <Panel key={code} className="p-3">
                <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setExpanded(isOpen ? null : `n-${code}`)} aria-expanded={isOpen}>
                  <span className="text-3xl">{flagOf(code)}</span>
                  <p className="flex-1 font-display text-lg font-bold uppercase">{nationName(code)}</p>
                  <span className="font-display text-lg font-bold">
                    {got}/{players.length}
                  </span>
                  <span aria-hidden="true">{isOpen ? '▲' : '▼'}</span>
                </button>
                {isOpen && (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {players.map((p) => (
                      <Sticker key={p.id} player={p} have={have(p.id)} number={numbers.get(p.id) ?? 0} />
                    ))}
                  </div>
                )}
              </Panel>
            );
          })}
          <p className="text-center text-[11px] text-graphite-500">Seleções agrupam os jogadores por nacionalidade. Sem fotos, escudos ou marcas oficiais.</p>
        </div>
      )}

      {tab === 'pacotes' && (
        <div className="space-y-4">
          {state.packs.length === 0 ? (
            <EmptyState icon="🎁" title="Nenhum pacote" text="Ganhe pacotes vencendo partidas difíceis, completando missões, conquistas e coleções, ou compre com suas moedas aqui embaixo." />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {state.packs.map((p) => (
                <Panel key={p.id} className="flex flex-col items-center gap-2 p-3 text-center">
                  <PackArt type={p.type} size={130} />
                  <p className="font-display text-lg font-bold uppercase">{PACKS[p.type].name}</p>
                  <p className="text-[11px] text-graphite-300">{p.origin}</p>
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={async () => {
                      const r = await run((b) => b.openPack(p.id), { pick: (x) => x.state });
                      if (r) setOpened(r.opened);
                    }}
                  >
                    Abrir
                  </Button>
                </Panel>
              ))}
            </div>
          )}
          <Panel>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-display text-lg font-extrabold uppercase text-gold-400">🛒 Loja de pacotes</p>
              <span className="text-sm text-graphite-300">
                Saldo: <Coins value={balance} />
              </span>
            </div>
            <ul className="space-y-2">
              {Object.values(PACKS).map((d) => (
                <li key={d.type} className="flex items-center gap-3 rounded-2xl bg-black/25 p-2">
                  <PackArt type={d.type} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold uppercase leading-tight">{d.name}</p>
                    <p className="text-xs text-graphite-300">
                      {d.cards} cartas · {RARITY_LABEL[d.base]}
                    </p>
                    <Coins value={d.price} size={14} />
                  </div>
                  <Button size="sm" variant="green" disabled={busy || balance < d.price} onClick={() => setBuying(d.type)} data-testid={`buy-pack-${d.type}`}>
                    {balance < d.price ? 'Sem saldo' : 'Comprar'}
                  </Button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-graphite-400">Só com as moedas ganhas no jogo. Não existe compra com dinheiro real.</p>
          </Panel>
          <Panel>
            <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Chances de cada pacote</p>
            <p className="mb-2 text-xs text-graphite-300">Cada pacote traz jogadores do seu nível e, com sorte, uma carta vem um nível acima. As chances, por carta, são sempre mostradas aqui.</p>
            <table className="w-full text-center text-xs">
              <thead>
                <tr className="text-graphite-300">
                  <th className="text-left">Pacote</th>
                  {RARITY_ORDER.map((r) => (
                    <th key={r}>{RARITY_LABEL[r]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.values(PACKS).map((d) => (
                  <tr key={d.type} className="border-t border-white/5">
                    <td className="py-1 text-left font-bold">
                      {d.name} ({d.cards})
                    </td>
                    {RARITY_ORDER.map((r) => (
                      <td key={r}>{Math.round(d.odds[r] * 100)}%</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-2 space-y-0.5 text-[11px] text-graphite-400">
              {Object.values(PACKS).map((d) => (
                <li key={d.type}>
                  🍀 {d.name}: todas as cartas {RARITY_LABEL[d.base]}; em cada uma, {Math.round(d.luck * 100)}% de chance de vir {d.luckLabel}.
                </li>
              ))}
            </ul>
          </Panel>
          {state.packHistory.length > 0 && (
            <Panel>
              <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Últimos pacotes abertos</p>
              <ul className="space-y-2">
                {state.packHistory.slice(0, 8).map((h) => (
                  <li key={h.id} className="text-xs text-graphite-300">
                    <b className="text-white">{PACKS[h.type].name}</b> · {new Date(h.openedAt).toLocaleString('pt-BR')} —{' '}
                    {h.players.map((x) => catalog.get(x.playerId)?.name ?? '?').join(', ')}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      {tab === 'repetidas' && (
        <div className="space-y-2">
          {duplicates.length === 0 ? (
            <EmptyState icon="🃏" title="Sem repetidas" text="Figurinhas repetidas dos pacotes aparecem aqui." />
          ) : (
            duplicates.map(({ player, entry }) => {
              const ownsCard = state.cards.some((c) => c.playerId === player.id);
              return (
                <Panel key={player.id} className="flex items-center gap-3 p-2">
                  <PlayerCard player={player} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold uppercase">{player.name}</p>
                    <p className="text-xs text-graphite-300">{entry.duplicates}× repetida</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="sm" disabled={busy} onClick={() => run((b) => b.exchangeDuplicate(player.id, 'moedas'), { success: 'Trocada por moedas!' })}>
                      <Coins value={ECONOMY.duplicateCoins[player.rarity]} size={14} />
                    </Button>
                    <Button size="sm" variant="green" disabled={busy || !ownsCard} title={ownsCard ? '' : 'Tenha o jogador no elenco para evoluir'} onClick={() => run((b) => b.exchangeDuplicate(player.id, 'evoluir'), { success: `${player.name} ganhou XP!` })}>
                      +{ECONOMY.duplicateXp[player.rarity]} XP
                    </Button>
                  </div>
                </Panel>
              );
            })
          )}
        </div>
      )}

      <Sheet open={!!buyDef} onClose={() => setBuying(null)} title="Comprar pacote">
        {buyDef && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <PackArt type={buyDef.type} size={96} />
              <div>
                <p className="font-display text-2xl font-extrabold uppercase">{buyDef.name}</p>
                <p className="text-sm text-graphite-300">
                  {buyDef.cards} cartas de nível {RARITY_LABEL[buyDef.base]}. Em cada uma, {Math.round(buyDef.luck * 100)}% de chance de vir {buyDef.luckLabel}.
                </p>
              </div>
            </div>
            <div className="space-y-1 rounded-2xl bg-black/30 p-3 text-sm">
              <div className="flex justify-between">
                <span>Preço</span>
                <Coins value={buyDef.price} />
              </div>
              <div className="flex justify-between">
                <span>Seu saldo</span>
                <Coins value={balance} />
              </div>
              <div className="flex justify-between border-t border-white/10 pt-1 font-bold">
                <span>Depois da compra</span>
                <Coins value={Math.max(0, balance - buyDef.price)} />
              </div>
            </div>
            <p className="text-xs text-graphite-400">Os jogadores são sorteados e podem vir repetidos. Não dá para devolver o pacote.</p>
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setBuying(null)}>
                Cancelar
              </Button>
              <Button
                variant="green"
                className="flex-1"
                disabled={busy || balance < buyDef.price}
                onClick={async () => {
                  const r = await run((b) => b.buyPack(buyDef.type, newRequestId()), { success: `${buyDef.name} comprado! Agora é só abrir.` });
                  if (r) {
                    setBuying(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                Confirmar
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {opened && <PackOpening opened={opened} catalog={catalog} onClose={() => setOpened(null)} />}
    </div>
  );
}
