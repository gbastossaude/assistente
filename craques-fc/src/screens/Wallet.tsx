import { useMemo, useState } from 'react';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel } from '@/components/ui/Panel.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { LEDGER_KIND_LABEL, verifyLedger } from '@/domain/ledger.ts';
import type { LedgerKind } from '@/domain/types.ts';

export default function Wallet() {
  const { state, mode } = useReadyGame();
  const [kind, setKind] = useState<LedgerKind | ''>('');
  const check = useMemo(() => verifyLedger(state.wallet), [state.wallet]);
  const entries = [...state.wallet.ledger].reverse().filter((e) => !kind || e.kind === kind);
  const earned = state.wallet.ledger.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0);
  const spent = state.wallet.ledger.filter((e) => e.amount < 0).reduce((a, e) => a - e.amount, 0);
  return (
    <div className="space-y-4">
      <PageHeader title="Carteira" subtitle="Moedas do jogo — sem valor em dinheiro real" />
      <Panel className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-graphite-300">Saldo</p>
        <Coins value={state.wallet.balance} size={36} className="text-5xl text-gold-300" />
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-pitch-500/15 p-2">
            <p className="text-graphite-300">Ganhou</p>
            <p className="font-display text-xl font-bold text-pitch-400">+{earned.toLocaleString('pt-BR')}</p>
          </div>
          <div className="rounded-2xl bg-red-500/15 p-2">
            <p className="text-graphite-300">Gastou</p>
            <p className="font-display text-xl font-bold text-red-300">-{spent.toLocaleString('pt-BR')}</p>
          </div>
        </div>
        <p className={`mt-3 text-xs font-semibold ${check.ok ? 'text-pitch-400' : 'text-red-400'}`}>
          {mode === 'cloud' ? '🔒 Livro-razão no servidor: cada lançamento é imutável e auditado.' : check.ok ? `🔒 Livro-razão íntegro: ${state.wallet.ledger.length} lançamentos conferidos.` : '⚠️ Registros alterados fora do jogo detectados.'}
        </p>
      </Panel>
      <label className="flex items-center gap-2 text-sm">
        <span className="text-graphite-300">Filtrar</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as LedgerKind | '')} className="rounded-lg border border-white/15 bg-navy-900 px-2 py-1">
          <option value="">Tudo</option>
          {(Object.keys(LEDGER_KIND_LABEL) as LedgerKind[]).map((k) => (
            <option key={k} value={k}>
              {LEDGER_KIND_LABEL[k]}
            </option>
          ))}
        </select>
      </label>
      <ul className="space-y-1.5">
        {entries.map((e) => (
          <li key={e.id} className="panel flex items-center gap-3 rounded-2xl px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{e.description}</p>
              <p className="text-[11px] text-graphite-500">
                #{e.seq} · {LEDGER_KIND_LABEL[e.kind]} · {new Date(e.at).toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="text-right">
              <p className={`font-display text-lg font-bold ${e.amount > 0 ? 'text-pitch-400' : 'text-red-300'}`}>
                {e.amount > 0 ? '+' : ''}
                {e.amount.toLocaleString('pt-BR')}
              </p>
              <p className="text-[11px] text-graphite-500">saldo {e.balanceAfter.toLocaleString('pt-BR')}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
