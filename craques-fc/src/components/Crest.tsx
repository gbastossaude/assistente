import type { ClubIdentity } from '@/domain/types.ts';

const SYMBOLS: Record<ClubIdentity['symbol'], string> = {
  estrela: 'M50 22l7.6 15.4 17 2.5-12.3 12 2.9 16.9L50 60.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z',
  raio: 'M56 18L34 54h14l-6 30 24-38H52z',
  coroa: 'M26 62l-4-30 16 14 12-20 12 20 16-14-4 30z',
  bola: 'M50 24a26 26 0 1 0 0.01 0zm0 10l9 6.5-3.4 10.5h-11.2L41 40.5z',
  leao: 'M50 22c-14 0-24 10-24 24 0 10 6 18 14 22l10 6 10-6c8-4 14-12 14-22 0-14-10-24-24-24zm-8 20a3 3 0 1 1 0 .1zm16 0a3 3 0 1 1 0 .1zM44 56h12l-6 6z',
  aguia: 'M50 30l-8-10-4 12-18-4 12 14-8 10 16-2 10 16 10-16 16 2-8-10 12-14-18 4-4-12z',
};

/** Escudo ORIGINAL do clube do usuário (gerado em SVG). */
export function Crest({ identity, size = 64 }: { identity: Pick<ClubIdentity, 'primary' | 'secondary' | 'crest' | 'symbol' | 'shortName'>; size?: number }) {
  const { primary, secondary } = identity;
  const shape =
    identity.crest === 'circulo' ? (
      <circle cx="50" cy="50" r="44" fill={primary} stroke={secondary} strokeWidth="6" />
    ) : identity.crest === 'diamante' ? (
      <path d="M50 4l44 46-44 46L6 50z" fill={primary} stroke={secondary} strokeWidth="6" strokeLinejoin="round" />
    ) : (
      <path d="M50 4l40 12v30c0 26-18 42-40 50C28 88 10 72 10 46V16z" fill={primary} stroke={secondary} strokeWidth="6" strokeLinejoin="round" />
    );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Escudo ${identity.shortName}`}>
      {shape}
      <path d={SYMBOLS[identity.symbol]} fill={secondary} />
      <text x="50" y="86" textAnchor="middle" fontFamily="Barlow Condensed, Arial Narrow, sans-serif" fontWeight="800" fontSize="13" fill={secondary}>
        {identity.shortName}
      </text>
    </svg>
  );
}
