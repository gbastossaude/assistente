import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { Button } from '@/components/ui/Button.tsx';
import { fieldCard, teamOverall } from '@/domain/squad.ts';

/** Oferece colocar no time titular um jogador recém-ganho, mostrando quanto o time melhora. */
export function FieldCardOffer({ playerId }: { playerId: string }) {
  const { state, run, busy } = useReadyGame();
  const { resolved, overall } = useSquadInfo();
  const card = state.cards.find((c) => c.playerId === playerId);
  if (!card) return null;
  if (state.lineup.starters.includes(card.id)) return <p className="text-center text-sm font-bold text-pitch-300" data-testid="field-done">✅ Titular! Força do time: {overall}</p>;
  const swap = fieldCard(state.lineup, resolved, card.id);
  if (!swap) return <p className="text-center text-xs text-graphite-300">Foi para o elenco. Seus titulares da posição ainda são mais fortes.</p>;
  const out = swap.replacedId ? resolved.get(swap.replacedId) : undefined;
  const after = teamOverall(swap.lineup, resolved);
  return (
    <div className="w-full space-y-2 text-center">
      <p className="text-sm">
        Força do time: <b>{overall}</b>
        {after > overall ? <b className="text-pitch-300"> → {after}</b> : <span className="text-graphite-300"> (mais craques e ela sobe!)</span>}
      </p>
      {out && (
        <p className="text-xs text-graphite-300">
          Entra no lugar de {out.player.name} ({out.overall})
        </p>
      )}
      <Button variant="gold" className="w-full" disabled={busy} onClick={() => run((b) => b.saveLineup(swap.lineup))} data-testid="field-card">
        ⚽ Colocar no time
      </Button>
    </div>
  );
}
