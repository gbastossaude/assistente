import { motion } from 'framer-motion';
import { getCompetition, positionLabel } from '@/domain/championship.ts';
import type { ChampionshipUpdate } from '@/domain/game.ts';
import { rewardText } from '@/domain/packs.ts';

/** O que o resultado significou no campeonato: avançou, foi para os pênaltis, caiu ou foi campeão. */
export function ChampionshipOutcome({ update }: { update: ChampionshipUpdate }) {
  const c = getCompetition(update.competitionId);
  if (!c) return null;
  const champion = update.position === 1;
  const prize = update.reward && rewardText(update.reward);
  const title = update.status === 'penaltis' ? 'Vai para os pênaltis!' : update.status === 'segue' ? (c.format === 'liga' ? 'Rodada encerrada' : 'Classificado!') : champion ? 'É campeão!' : positionLabel(c, update.position!);
  return (
    <motion.section initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 0.2 }} data-testid="champ-outcome" className={`panel rounded-3xl p-4 text-center ${champion ? 'glow-gold border border-gold-400' : ''}`}>
      {champion && <p className="text-7xl">🏆</p>}
      <p className="font-display text-3xl font-extrabold uppercase">{title}</p>
      <p className="text-sm text-graphite-300">
        {c.name} · {update.round}
      </p>
      {prize && <p className="mt-1 font-bold text-gold-300">Prêmio: {prize}</p>}
    </motion.section>
  );
}
