import { useState } from 'react';
import { motion } from 'framer-motion';

/** Teclado numérico para o PIN do responsável. */
export function PinPad({ onSubmit, label = 'PIN do responsável', busy, error }: { onSubmit: (pin: string) => void; label?: string; busy?: boolean; error?: string | null }) {
  const [pin, setPin] = useState('');
  const press = (d: string) => setPin((p) => (p.length < 6 ? p + d : p));
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm font-semibold text-graphite-300">{label}</p>
      <div className="flex gap-2" aria-label={`${pin.length} dígitos digitados`}>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < pin.length ? 'border-gold-400 bg-gold-400' : 'border-white/30'}`} />
        ))}
      </div>
      {error && (
        <motion.p initial={{ x: -6 }} animate={{ x: [6, -6, 4, 0] }} className="text-sm font-semibold text-red-400" role="alert">
          {error}
        </motion.p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => press(d)} className="h-14 w-16 rounded-2xl bg-white/10 font-display text-2xl font-bold active:bg-white/20">
            {d}
          </button>
        ))}
        <button type="button" onClick={() => setPin('')} className="h-14 w-16 rounded-2xl bg-white/5 text-sm font-bold" aria-label="Limpar">
          Limpar
        </button>
        <button type="button" onClick={() => press('0')} className="h-14 w-16 rounded-2xl bg-white/10 font-display text-2xl font-bold">
          0
        </button>
        <button
          type="button"
          disabled={pin.length < 4 || busy}
          onClick={() => {
            onSubmit(pin);
            setPin('');
          }}
          className="h-14 w-16 rounded-2xl bg-pitch-500 text-sm font-bold disabled:opacity-40"
        >
          OK
        </button>
      </div>
    </div>
  );
}
