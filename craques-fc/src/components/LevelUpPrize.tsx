import { motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { PlayerCard, RarityTag } from '@/components/PlayerCard.tsx';
import type { LevelUp } from '@/domain/types.ts';

/** Comemoração de subida de nível do clube, com a figurinha ganha. */
export function LevelUpPrize({ levelUp }: { levelUp: LevelUp }) {
  const { catalog } = useReadyGame();
  const player = catalog.get(levelUp.playerId);
  if (!player) return null;
  return (
    <motion.section
      initial={{ rotateY: 90, scale: 0.7 }}
      animate={{ rotateY: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.4 }}
      data-testid="level-up"
      className="panel flex flex-col items-center gap-2 rounded-3xl border border-gold-500/50 p-4 text-center"
    >
      <p className="font-display text-3xl font-extrabold uppercase">
        🎉 <span className="text-gold-gradient">Nível {levelUp.level}!</span>
      </p>
      <p className="text-sm text-graphite-200">Seu clube subiu de nível e ganhou uma figurinha!</p>
      <PlayerCard player={player} size="md" badge={levelUp.duplicate ? 'REPETIDA' : levelUp.isNew ? 'NOVA!' : undefined} />
      <RarityTag rarity={player.rarity} />
      {levelUp.duplicate && <p className="text-xs text-graphite-300">Já estava no elenco (ou o elenco está cheio): foi para as repetidas do álbum.</p>}
    </motion.section>
  );
}
