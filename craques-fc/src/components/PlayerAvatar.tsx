import type { AvatarLook } from '@/domain/types.ts';

/** Ilustração ORIGINAL gerada em SVG a partir do "look" do jogador (sem fotos de pessoas reais). */
const SKIN = ['#f5d0b5', '#e8b48f', '#c98e66', '#a86b45', '#7d4a2c', '#5a3420'];
const HAIR = ['#1b1b1b', '#4a2c17', '#8b5a2b', '#d9b26a', '#b5462a'];

function Hair({ style, color }: { style: number; color: string }) {
  switch (style % 7) {
    case 0: // curto
      return <path d="M30 40c0-14 9-22 20-22s20 8 20 22c-3-6-9-9-20-9s-17 3-20 9z" fill={color} />;
    case 1: // raspado
      return <path d="M31 38c1-12 9-18 19-18s18 6 19 18c-5-4-11-6-19-6s-14 2-19 6z" fill={color} opacity={0.75} />;
    case 2: // cacheado / black power
      return (
        <g fill={color}>
          {[30, 37, 44, 51, 58, 65, 70].map((x, i) => (
            <circle key={i} cx={x} cy={i % 2 ? 22 : 27} r={8} />
          ))}
          <circle cx="50" cy="18" r="9" />
        </g>
      );
    case 3: // moicano
      return <path d="M44 14h12l2 22h-16z" fill={color} />;
    case 4: // topete
      return <path d="M29 40c0-15 9-24 22-24 9 0 16 4 19 12-6-2-10 0-16 2-8 3-17 3-25 10z" fill={color} />;
    case 5: // comprido
      return <path d="M28 44c0-17 9-27 22-27s22 10 22 27v14c-3 0-4-5-4-10 0-10-6-17-18-17s-18 7-18 17c0 5-1 10-4 10z" fill={color} />;
    default: // careca
      return null;
  }
}

export function PlayerAvatar({ look, size = 96, className = '' }: { look: AvatarLook; size?: number; className?: string }) {
  const skin = SKIN[look.skin % SKIN.length]!;
  const hair = HAIR[look.hairColor % HAIR.length]!;
  const [kit1, kit2] = look.kit;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      {/* camisa */}
      <path d="M14 100c2-18 14-26 36-26s34 8 36 26z" fill={kit1} />
      <path d="M38 76l12 10 12-10" fill="none" stroke={kit2} strokeWidth="4" strokeLinecap="round" />
      <path d="M18 92c8-4 14-6 20-6M82 92c-8-4-14-6-20-6" stroke={kit2} strokeWidth="3" opacity="0.7" />
      {/* pescoço */}
      <rect x="43" y="62" width="14" height="14" rx="5" fill={skin} />
      {/* orelhas e rosto */}
      <ellipse cx="30" cy="46" rx="4" ry="6" fill={skin} />
      <ellipse cx="70" cy="46" rx="4" ry="6" fill={skin} />
      <ellipse cx="50" cy="44" rx="20" ry="23" fill={skin} />
      <Hair style={look.hair} color={hair} />
      {/* sobrancelhas, olhos, sorriso */}
      <path d="M39 39h7M54 39h7" stroke="#2a1a10" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="42.5" cy="45" r="2.6" fill="#1a1a1a" />
      <circle cx="57.5" cy="45" r="2.6" fill="#1a1a1a" />
      <circle cx="43.3" cy="44.2" r="0.8" fill="#fff" />
      <circle cx="58.3" cy="44.2" r="0.8" fill="#fff" />
      <path d="M50 47v5" stroke="#00000033" strokeWidth="2" strokeLinecap="round" />
      <path d="M43 56c4 4 10 4 14 0" fill="none" stroke="#5b2b1a" strokeWidth="2.4" strokeLinecap="round" />
      {look.beard > 0 && <path d="M32 50c2 14 9 19 18 19s16-5 18-19c-3 6-9 8-18 8s-15-2-18-8z" fill={hair} opacity={look.beard === 1 ? 0.55 : 0.9} />}
    </svg>
  );
}
