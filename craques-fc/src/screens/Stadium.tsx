import { useState } from 'react';
import { useReadyGame } from '@/store/game-store.tsx';
import { newRequestId } from '@/hooks/useDerived.ts';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { Sheet } from '@/components/ui/Sheet.tsx';
import { StadiumArt } from '@/components/StadiumArt.tsx';
import { STADIUM_LEVELS, nextStadiumLevel, stadiumLevel } from '@/domain/stadium.ts';

const boostText = (boost: number) => (boost > 1 ? `+${((boost - 1) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%` : 'sem bônus');

export default function Stadium() {
  const { state, run, busy } = useReadyGame();
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const now = stadiumLevel(state.stadium.level);
  const next = nextStadiumLevel(state.stadium.level);
  const balance = state.wallet.balance;
  const rows = [
    ['👥', 'Capacidade', (l: typeof now) => `${l.capacity.toLocaleString('pt-BR')} lugares`],
    ['🎟️', 'Bilheteria por jogo em casa', (l: typeof now) => `${l.gate.toLocaleString('pt-BR')} moedas`],
    ['📣', 'Força da torcida em casa', (l: typeof now) => boostText(l.boost)],
  ] as const;

  return (
    <div className="space-y-4">
      <PageHeader title="Estádio" subtitle={`Nível ${now.level}: ${now.title}`} />
      <Panel>
        <StadiumArt level={now.level} primary={state.club.primary} secondary={state.club.secondary} />
        {name === null ? (
          <div className="mt-3 flex items-center justify-between gap-2">
            <h2 className="min-w-0 truncate font-display text-2xl font-extrabold uppercase">{state.stadium.name}</h2>
            <Button size="sm" variant="ghost" onClick={() => setName(state.stadium.name)}>
              ✏️ Nome
            </Button>
          </div>
        ) : (
          <form
            className="mt-3 flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await run((b) => b.renameStadium(name), { success: 'Nome do estádio salvo!' });
              if (r) setName(null);
            }}
          >
            <input aria-label="Nome do estádio" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
            <Button size="sm" type="submit" disabled={busy || name.trim().length < 3}>
              Salvar
            </Button>
          </form>
        )}
        <ul className="mt-3 space-y-2">
          {rows.map(([icon, label, value]) => (
            <li key={label} className="flex items-center gap-3 rounded-2xl bg-black/25 px-3 py-2 text-sm">
              <span className="text-2xl" aria-hidden="true">{icon}</span>
              <span className="flex-1 text-graphite-300">{label}</span>
              <span className="text-right font-bold">
                {value(now)}
                {next && <span className="block text-xs text-pitch-400">depois: {value(next)}</span>}
              </span>
            </li>
          ))}
        </ul>
        {next ? (
          <Button size="lg" variant="green" className="mt-4 w-full" disabled={busy || balance < next.cost} onClick={() => setConfirm(true)} data-testid="stadium-upgrade">
            🏗️ Melhorar · <Coins value={next.cost} />
          </Button>
        ) : (
          <p className="mt-4 rounded-2xl bg-gold-500/15 p-3 text-center font-bold text-gold-200">🏆 Seu estádio está no nível máximo!</p>
        )}
        {next && balance < next.cost && <p className="mt-2 text-center text-xs text-graphite-300">Faltam {(next.cost - balance).toLocaleString('pt-BR')} moedas.</p>}
      </Panel>

      <Panel>
        <SectionTitle>Todos os níveis</SectionTitle>
        <ol className="space-y-1.5">
          {STADIUM_LEVELS.map((l) => (
            <li key={l.level} className={`flex items-center gap-3 rounded-2xl px-3 py-2 text-sm ${l.level === now.level ? 'bg-gold-500/20' : 'bg-black/25'} ${l.level > now.level ? 'opacity-70' : ''}`}>
              <span className="w-6 text-center font-display text-xl font-extrabold">{l.level <= now.level ? '✓' : l.level}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{l.title}</span>
                <span className="block text-xs text-graphite-300">
                  {l.capacity.toLocaleString('pt-BR')} lugares · bilheteria {l.gate.toLocaleString('pt-BR')} · torcida {boostText(l.boost)}
                </span>
              </span>
              {l.level > now.level && <Coins value={l.cost} size={14} />}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] text-graphite-400">Bilheteria e torcida valem nos amistosos e nos jogos de campeonato em casa.</p>
      </Panel>

      <Sheet open={confirm && !!next} onClose={() => setConfirm(false)} title="Melhorar estádio">
        {next && (
          <div className="space-y-4">
            <StadiumArt level={next.level} primary={state.club.primary} secondary={state.club.secondary} />
            <p className="text-center">
              Subir para o nível {next.level} (<b>{next.title}</b>) por <span className="text-gold-300"><Coins value={next.cost} /></span>?
            </p>
            <p className="text-center text-xs text-graphite-300">Saldo depois da obra: {Math.max(0, balance - next.cost).toLocaleString('pt-BR')} moedas.</p>
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setConfirm(false)}>
                Cancelar
              </Button>
              <Button
                variant="green"
                className="flex-1"
                disabled={busy || balance < next.cost}
                onClick={async () => {
                  const r = await run((b) => b.upgradeStadium(newRequestId()), { success: `${next.title} pronto!` });
                  if (r) setConfirm(false);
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
