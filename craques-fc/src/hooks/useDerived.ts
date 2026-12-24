import { useMemo } from 'react';
import { computeChemistry, resolveCards, teamOverall } from '@/domain/squad.ts';
import { buildCollections } from '@/domain/progression.ts';
import { useReadyGame } from '@/store/game-store.tsx';

/** Dados derivados do elenco (memoizados). */
export function useSquadInfo() {
  const { state, catalog } = useReadyGame();
  return useMemo(() => {
    const resolved = resolveCards(state.cards, catalog);
    const chem = computeChemistry(state.lineup, resolved);
    return { resolved, overall: teamOverall(state.lineup, resolved), chemistry: chem.total, chemistryPerSlot: chem.perSlot };
  }, [state.cards, state.lineup, catalog]);
}

export function useCollections() {
  const { catalog } = useReadyGame();
  return useMemo(() => buildCollections(catalog), [catalog]);
}

export function newRequestId(): string {
  return crypto.randomUUID();
}
