import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Catalog } from '@/domain/catalog/index.ts';
import type { OpenedPack } from '@/domain/types.ts';
import { RARITY_LABEL } from '@/domain/rarity.ts';
import { PlayerCard, RARITY_TEXT } from './PlayerCard.tsx';
import { PackArt } from './PackArt.tsx';
import { Button } from './ui/Button.tsx';

/** Animação de abertura de pacote: rasga o pacote e revela as cartas uma a uma. */
export function PackOpening({ opened, catalog, onClose }: { opened: OpenedPack; catalog: Catalog; onClose: () => void }) {
  const [phase, setPhase] = useState<'sealed' | 'burst' | 'reveal' | 'summary'>('sealed');
  const [index, setIndex] = useState(0);
  const players = opened.players.map((x) => ({ ...x, player: catalog.require(x.playerId) }));
  const current = players[index];
  const best = players[players.length - 1]!;
  const special = current && (current.lucky || current.player.rarity === 'epico' || current.player.rarity === 'lendario');
  const luckyCount = players.filter((p) => p.lucky).length;

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-navy-950/95 p-6" role="dialog" aria-modal="true" aria-label="Abrindo pacote">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgb(212_175_55/0.25),transparent_60%)]" />
      <AnimatePresence mode="wait">
        {phase === 'sealed' && (
          <motion.button
            key="sealed"
            type="button"
            aria-label="Toque para abrir o pacote"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, rotate: [0, -3, 3, -3, 0] }}
            transition={{ rotate: { repeat: Infinity, duration: 1.2 } }}
            exit={{ scale: 1.6, opacity: 0 }}
            onClick={() => {
              setPhase('burst');
              setTimeout(() => setPhase('reveal'), 650);
            }}
            className="flex flex-col items-center gap-4"
          >
            <PackArt type={opened.type} size={260} />
            <span className="font-display text-2xl font-extrabold uppercase text-gold-300">Toque para abrir!</span>
          </motion.button>
        )}
        {phase === 'burst' && (
          <motion.div key="burst" initial={{ scale: 0.2, opacity: 1 }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 0.65 }} className="h-48 w-48 rounded-full bg-gold-300 blur-xl" />
        )}
        {phase === 'reveal' && current && (
          <motion.div key={`card-${index}`} className="flex flex-col items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -80 }}>
            <p className="font-display text-lg font-bold uppercase text-graphite-300">
              Carta {index + 1} de {players.length}
            </p>
            <motion.div initial={{ rotateY: 180, scale: 0.6 }} animate={{ rotateY: 0, scale: special ? 1.08 : 1 }} transition={{ type: 'spring', damping: 14, stiffness: 120, delay: 0.15 }} style={{ perspective: 800 }}>
              <PlayerCard player={current.player} size="lg" badge={current.isNew ? 'Nova!' : 'Repetida'} />
            </motion.div>
            <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className={`font-display text-3xl font-extrabold uppercase ${RARITY_TEXT[current.player.rarity]}`}>
              {RARITY_LABEL[current.player.rarity]}!
            </motion.p>
            {current.lucky && (
              <motion.p initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [1.3, 1], opacity: 1 }} transition={{ delay: 0.7 }} className="rounded-full bg-gold-400 px-4 py-1 font-display text-xl font-extrabold uppercase text-navy-950" data-testid="pack-lucky">
                🍀 Que sorte! Veio um nível acima!
              </motion.p>
            )}
            <Button onClick={() => (index + 1 < players.length ? setIndex(index + 1) : setPhase('summary'))}>{index + 1 < players.length ? 'Próxima carta' : 'Ver todas'}</Button>
          </motion.div>
        )}
        {phase === 'summary' && (
          <motion.div key="summary" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex w-full max-w-md flex-col items-center gap-4">
            <h2 className="font-display text-3xl font-extrabold uppercase text-gold-gradient">Pacote aberto!</h2>
            <div className="flex flex-wrap justify-center gap-2">
              {players.map((p, i) => (
                <PlayerCard key={i} player={p.player} size="sm" badge={p.lucky ? 'Sorte!' : p.isNew ? 'Nova' : undefined} />
              ))}
            </div>
            <p className="text-center text-sm text-graphite-300">
              Destaque: <b className="text-white">{best.player.name}</b>.{luckyCount > 0 && <b className="text-gold-300"> 🍀 {luckyCount} carta(s) vieram com sorte!</b>} Figurinhas novas entram no álbum; jogadores novos entram no elenco (se houver vaga). Repetidas podem virar moedas ou evolução.
            </p>
            <Button variant="green" onClick={onClose}>
              Continuar
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
