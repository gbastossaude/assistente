import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function Splash({ children, compact }: { children?: ReactNode; compact?: boolean }) {
  return (
    <div className={`stadium-bg flex flex-col items-center justify-center gap-4 ${compact ? 'min-h-[60dvh]' : 'min-h-dvh'}`} role="status" aria-label="Carregando">
      <motion.img
        src="/favicon.svg"
        alt=""
        width={compact ? 56 : 96}
        height={compact ? 56 : 96}
        animate={{ rotate: [0, -6, 6, 0], scale: [1, 1.05, 1] }}
        transition={{ repeat: Infinity, duration: 1.6 }}
      />
      {!compact && <p className="font-display text-4xl font-extrabold uppercase text-gold-gradient">Craques FC</p>}
      {children ?? <p className="text-sm text-graphite-300">Carregando…</p>}
    </div>
  );
}
