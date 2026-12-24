import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

type Variant = 'gold' | 'green' | 'navy' | 'ghost' | 'danger';
const styles: Record<Variant, string> = {
  gold: 'bg-gradient-to-b from-gold-300 via-gold-500 to-gold-600 text-navy-950 shadow-[0_4px_0_#7a5e10] active:shadow-none',
  green: 'bg-gradient-to-b from-pitch-400 to-pitch-600 text-white shadow-[0_4px_0_#0a4d2a] active:shadow-none',
  navy: 'bg-gradient-to-b from-navy-600 to-navy-700 text-white border border-white/10 shadow-[0_4px_0_#050b1f] active:shadow-none',
  ghost: 'bg-white/5 text-white border border-white/10 hover:bg-white/10',
  danger: 'bg-gradient-to-b from-red-500 to-red-700 text-white shadow-[0_4px_0_#5b0c0c] active:shadow-none',
};

export function Button({
  variant = 'gold',
  size = 'md',
  children,
  className = '',
  ...rest
}: { variant?: Variant; size?: 'sm' | 'md' | 'lg'; children: ReactNode } & HTMLMotionProps<'button'>) {
  const sz = size === 'sm' ? 'px-3 py-1.5 text-sm rounded-xl' : size === 'lg' ? 'px-6 py-4 text-xl rounded-2xl' : 'px-4 py-2.5 text-base rounded-xl';
  return (
    <motion.button
      whileTap={{ scale: 0.95, y: 2 }}
      type="button"
      className={`font-display font-bold uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${styles[variant]} ${sz} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
