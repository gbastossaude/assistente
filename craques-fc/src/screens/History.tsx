import { useState } from 'react';
import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel, SectionTitle, EmptyState } from '@/components/ui/Panel.tsx';
import type { HistoryKind } from '@/domain/types.ts';

const KIND_LABEL: Record<HistoryKind, string> = { clube: '🏠 Clube', compra: '🟢 Compras', venda: '🔴 Vendas', pacote: '🎁 Pacotes', partida: '⚽ Partidas', missao: '✅ Missões', conquista: '🎖️ Conquistas', evolucao: '⬆️ Evolução', colecao: '📒 Coleção', quiz: '🧠 Quiz', penaltis: '🥅 Pênaltis', campeonato: '🏆 Campeonatos', treino: '🏋️ Treinos', estadio: '🏟️ Estádio' };

export default function History() {
  const { state } = useReadyGame();
  const [kind, setKind] = useState<HistoryKind | ''>('');
  const list = state.history.filter((h) => !kind || h.kind === kind);
  return (
    <div className="space-y-4">
      <PageHeader title="Histórico" subtitle="Tudo o que aconteceu no seu clube" />
      {state.matches.length > 0 && (
        <Panel>
          <SectionTitle>Partidas</SectionTitle>
          <ul className="space-y-1.5">
            {state.matches.slice(0, 15).map((m) => (
              <li key={m.id} className="flex items-center gap-2 rounded-xl bg-black/25 px-3 py-2 text-sm">
                <span className={`w-6 rounded text-center font-display font-bold ${m.outcome === 'vitoria' ? 'bg-pitch-500' : m.outcome === 'empate' ? 'bg-graphite-500' : 'bg-red-600'}`}>{m.outcome === 'vitoria' ? 'V' : m.outcome === 'empate' ? 'E' : 'D'}</span>
                <span className="font-display text-lg font-bold">
                  {m.goalsFor}x{m.goalsAgainst}
                </span>
                <span className="min-w-0 flex-1 truncate">{m.opponentName}{m.competition ? ` · ${m.competition}` : ''}</span>
                <span className="text-[11px] text-graphite-500">{new Date(m.playedAt).toLocaleDateString('pt-BR')}</span>
                {m.validated && <span title="Validado no servidor">✓</span>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button type="button" onClick={() => setKind('')} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${kind === '' ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
          Tudo
        </button>
        {(Object.keys(KIND_LABEL) as HistoryKind[]).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${kind === k ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
            {KIND_LABEL[k]}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon="📜" title="Nada por aqui" text="Jogue, contrate e abra pacotes para escrever a história do clube." />
      ) : (
        <ol className="relative space-y-2 border-l-2 border-gold-500/30 pl-4">
          {list.map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full bg-gold-400" />
              <p className="text-sm">{h.text}</p>
              <p className="text-[11px] text-graphite-500">{new Date(h.at).toLocaleString('pt-BR')}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
