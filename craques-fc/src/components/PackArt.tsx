import type { PackType } from '@/domain/types.ts';

const COLORS: Record<PackType, [string, string, string]> = {
  bronze: ['#f0b27a', '#b06a2c', '#5e3413'],
  prata: ['#f1f5f9', '#94a3b8', '#334155'],
  ouro: ['#fff1b8', '#d4af37', '#7a5e10'],
  lendario: ['#f5d0fe', '#a855f7', '#3b0764'],
};

/** Arte original do pacote de figurinhas. */
export function PackArt({ type, size = 120 }: { type: PackType; size?: number }) {
  const [a, b, c] = COLORS[type];
  const id = `pk-${type}`;
  return (
    <svg viewBox="0 0 80 110" width={size * 0.73} height={size} role="img" aria-label={`Pacote ${type}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <path d="M6 8l6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4v94l-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4z" fill={`url(#${id})`} stroke={c} strokeWidth="1.5" />
      <circle cx="40" cy="48" r="20" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" />
      <path d="M40 34l4.4 9 9.9 1.4-7.2 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z" fill="#fff" />
      <text x="40" y="88" textAnchor="middle" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="800" fontSize="12" fill="#fff">
        CRAQUES FC
      </text>
      <text x="40" y="99" textAnchor="middle" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="700" fontSize="9" fill="#fff" opacity="0.85">
        {type.toUpperCase()}
      </text>
    </svg>
  );
}
