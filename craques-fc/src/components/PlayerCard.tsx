import { motion } from 'framer-motion';
import { nationInfo } from '@/domain/catalog/real-catalog.ts';
import { RARITY_LABEL } from '@/domain/rarity.ts';
import type { CatalogPlayer, Rarity } from '@/domain/types.ts';
import { PlayerAvatar } from './PlayerAvatar.tsx';

export const RARITY_FRAME: Record<Rarity, string> = {
  comum: 'from-slate-200 via-slate-400 to-slate-600',
  raro: 'from-sky-300 via-blue-500 to-blue-800',
  epico: 'from-fuchsia-300 via-purple-500 to-purple-900',
  lendario: 'from-gold-300 via-gold-500 to-gold-600',
};

const RARITY_INNER: Record<Rarity, string> = {
  comum: 'from-slate-700 to-graphite-900',
  raro: 'from-blue-900 to-navy-950',
  epico: 'from-purple-950 to-navy-950',
  lendario: 'from-[#4a3608] to-navy-950',
};

export const RARITY_TEXT: Record<Rarity, string> = {
  comum: 'text-slate-200',
  raro: 'text-sky-300',
  epico: 'text-fuchsia-300',
  lendario: 'text-gold-300',
};

const SHORT = { velocidade: 'VEL', finalizacao: 'FIN', passe: 'PAS', drible: 'DRI', defesa: 'DEF', fisico: 'FIS' } as const;

export function flagOf(code: string): string {
  return nationInfo(code)?.flag ?? '🏳️';
}

export function nationName(code: string): string {
  return nationInfo(code)?.name ?? code;
}

interface Props {
  player: CatalogPlayer;
  overall?: number;
  level?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  badge?: string;
  selected?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
}

const SIZES = {
  xs: { w: 'w-[68px]', ovr: 'text-lg', name: 'text-[9px]', avatar: 40, attrs: false },
  sm: { w: 'w-[104px]', ovr: 'text-2xl', name: 'text-[11px]', avatar: 58, attrs: false },
  md: { w: 'w-[150px]', ovr: 'text-3xl', name: 'text-sm', avatar: 84, attrs: true },
  lg: { w: 'w-[220px]', ovr: 'text-5xl', name: 'text-lg', avatar: 130, attrs: true },
};

/** Carta colecionável do CRAQUES FC. */
export function PlayerCard({ player, overall, level, size = 'md', badge, selected, dimmed, onClick }: Props) {
  const s = SIZES[size];
  const shine = player.rarity === 'epico' || player.rarity === 'lendario';
  const ovr = overall ?? player.overall;
  const Comp = onClick ? motion.button : motion.div;
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      whileTap={onClick ? { scale: 0.96 } : undefined}
      aria-label={`${player.name}, ${player.position}, overall ${ovr}, ${RARITY_LABEL[player.rarity]}`}
      className={`relative ${s.w} shrink-0 rounded-[18px] bg-gradient-to-br p-[3px] text-left ${RARITY_FRAME[player.rarity]} ${player.rarity === 'lendario' ? 'glow-gold' : ''} ${
        selected ? 'ring-4 ring-pitch-400' : ''
      } ${dimmed ? 'opacity-40 grayscale' : ''}`}
    >
      <div className={`relative overflow-hidden rounded-[15px] bg-gradient-to-b ${RARITY_INNER[player.rarity]} ${shine ? 'card-shine' : ''}`}>
        <div className="flex items-start justify-between px-2 pt-1.5">
          <div className="flex flex-col items-center leading-none">
            <span className={`font-display font-extrabold ${s.ovr} ${RARITY_TEXT[player.rarity]}`}>{ovr}</span>
            <span className="font-display text-[11px] font-bold text-white/90">{player.position}</span>
            <span className="mt-0.5 text-sm" title={nationName(player.nationality)}>
              {flagOf(player.nationality)}
            </span>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            {player.source === 'demo' && size !== 'xs' && <span className="rounded bg-black/40 px-1 text-[8px] font-bold tracking-wider text-white/70">DEMO</span>}
            {player.source === 'real' && size !== 'xs' && (
              <span className="rounded bg-cyan-400/90 px-1 text-[8px] font-bold tracking-wider text-navy-950" title="Jogador real. Atributos estimados pelo jogo.">
                REAL
              </span>
            )}
            {player.category === 'historico' && size !== 'xs' && <span className="rounded bg-gold-600/80 px-1 text-[8px] font-bold text-navy-950">LENDA</span>}
            {level && level > 1 ? <span className="rounded bg-pitch-500 px-1 text-[9px] font-bold">Nv{level}</span> : null}
          </div>
        </div>
        <div className="-mt-3 flex justify-center">
          <PlayerAvatar look={player.look} size={s.avatar} />
        </div>
        <div className="bg-black/35 px-1.5 py-1 text-center">
          <p className={`truncate font-display font-bold uppercase ${s.name}`}>{player.name}</p>
          {s.attrs && (
            <div className="mt-1 grid grid-cols-3 gap-x-1 text-[10px] leading-tight">
              {(Object.keys(SHORT) as (keyof typeof SHORT)[]).map((k) => (
                <span key={k} className="flex justify-between gap-1 font-semibold">
                  <span className="text-white/55">{SHORT[k]}</span>
                  <span className="font-display">{player.attributes[k]}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        {badge && <span className="absolute left-1/2 top-1 -translate-x-1/2 rounded-full bg-pitch-500 px-2 text-[10px] font-extrabold uppercase shadow">{badge}</span>}
      </div>
    </Comp>
  );
}

export function RarityTag({ rarity }: { rarity: Rarity }) {
  return <span className={`rounded-full bg-gradient-to-r px-2 py-0.5 text-[11px] font-extrabold uppercase text-navy-950 ${RARITY_FRAME[rarity]}`}>{RARITY_LABEL[rarity]}</span>;
}
