import type { AvatarExtra, AvatarLook } from '@/domain/types.ts';

/** Ilustração ORIGINAL gerada em SVG a partir do "look" do jogador (sem fotos de pessoas reais). */
const SKIN = ['#f5d0b5', '#e8b48f', '#c98e66', '#a86b45', '#80492b', '#653c25'];
const HAIR = ['#1b1b1b', '#4a2c17', '#8b5a2b', '#d9b26a', '#b5462a', '#f1e6c4'];

/** linha do cabelo que várias opções compartilham */
const CAP = 'M30 40c0-14 9-22 20-22s20 8 20 22c-3-6-9-9-20-9s-17 3-20 9z';
const SHAVED = 'M31 38c1-12 9-18 19-18s18 6 19 18c-5-4-11-6-19-6s-14 2-19 6z';

/** Parte do cabelo que fica atrás da cabeça (volume e comprimento). */
function HairBack({ style, color }: { style: number; color: string }) {
  switch (style) {
    case 7: // black power
      return <circle cx="50" cy="32" r="28" fill={color} />;
    case 8: // dreads
      return (
        <g stroke={color} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M33 28c-6 8-8 22-8 38M38 26c-6 12-7 26-6 44M67 28c6 8 8 22 8 38M62 26c6 12 7 26 6 44" />
        </g>
      );
    case 11: // comprido cacheado
      return (
        <g fill={color}>
          {[
            [31, 28], [27, 37], [26, 47], [28, 57], [33, 65], [69, 28], [73, 37], [74, 47], [72, 57], [67, 65], [40, 21], [50, 18], [60, 21],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="8" />
          ))}
        </g>
      );
    case 10: // coque
      return <circle cx="50" cy="13" r="7.5" fill={color} />;
    default:
      return null;
  }
}

function Hair({ style, color, skin }: { style: number; color: string; skin: string }) {
  switch (style) {
    case 0: // curto
    case 10: // coque
    case 11: // comprido cacheado
    case 7: // black power
    case 8: // dreads
      return <path d={CAP} fill={color} />;
    case 1: // raspado
      return <path d={SHAVED} fill={color} opacity={0.75} />;
    case 2: // cacheado
      return (
        <g fill={color}>
          {[30, 37, 44, 51, 58, 65, 70].map((x, i) => (
            <circle key={i} cx={x} cy={i % 2 ? 22 : 27} r={8} />
          ))}
          <circle cx="50" cy="18" r="9" />
        </g>
      );
    case 3: // moicano
      return (
        <g fill={color}>
          <path d={SHAVED} opacity={0.3} />
          <path d="M43 13c4-3 10-3 14 0l1 19c-5-2-11-2-16 0z" />
        </g>
      );
    case 4: // topete
      return <path d="M29 40c0-15 9-24 22-24 9 0 16 4 19 12-6-2-10 0-16 2-8 3-17 3-25 10z" fill={color} />;
    case 5: // comprido
      return <path d="M28 44c0-17 9-27 22-27s22 10 22 27v14c-3 0-4-5-4-10 0-10-6-17-18-17s-18 7-18 17c0 5-1 10-4 10z" fill={color} />;
    case 9: // careca com laterais
      return <path d="M29 47c-2-8 0-14 5-19 0 7-3 11-2 19zM71 47c2-8 0-14-5-19 0 7 3 11 2 19z" fill={color} />;
    case 12: // "cascão"
      return (
        <g fill={color}>
          <path d={SHAVED} opacity={0.2} />
          <path d="M39 33c1-8 5-12 11-12s10 4 11 12c-3-3-7-4-11-4s-8 1-11 4z" />
        </g>
      );
    case 13: // penteado para trás
      return (
        <g>
          <path d="M29 42c-1-16 8-25 21-25s22 9 21 25c-2-7-5-11-9-13-7-3-17-3-24 0-4 2-7 6-9 13z" fill={color} />
          <path d="M40 28c1-4 3-7 5-9M50 27v-9M60 28c-1-4-3-7-5-9" stroke="#ffffff33" strokeWidth="1.2" fill="none" />
        </g>
      );
    case 14: // tranças
      return (
        <g>
          <path d={CAP} fill={color} />
          <path d="M36 34c1-6 3-10 6-13M43 32c0-5 1-9 3-13M50 31V18M57 32c0-5-1-9-3-13M64 34c-1-6-3-10-6-13" stroke={skin} strokeWidth="1.4" fill="none" />
        </g>
      );
    case 15: // topo cacheado, lateral raspada
      return (
        <g fill={color}>
          <path d={SHAVED} opacity={0.45} />
          {[37, 43, 50, 57, 63].map((x, i) => (
            <circle key={x} cx={x} cy={i === 0 || i === 4 ? 25 : 21} r="6.2" />
          ))}
          <path d="M35 29c4-4 26-4 30 0l-2 3c-7-3-19-3-26 0z" />
        </g>
      );
    default: // 6: careca
      return null;
  }
}

function Beard({ style, color }: { style: number; color: string }) {
  switch (style) {
    case 1:
    case 2:
      return <path d="M32 50c2 14 9 19 18 19s16-5 18-19c-3 6-9 8-18 8s-15-2-18-8z" fill={color} opacity={style === 1 ? 0.45 : 0.9} />;
    case 3: // cavanhaque
      return (
        <g fill={color}>
          <path d="M43 62c2 2 12 2 14 0 1 5-2 7.5-7 7.5S42 67 43 62z" />
          <path d="M43 54.5c3-2 11-2 14 0l-1 1c-4-1-8-1-12 0z" opacity={0.8} />
        </g>
      );
    case 4: // bigode
      return <path d="M40 56c2-4 7-5 10-3 3-2 8-1 10 3-4-1-7-1-10-.8-3-.2-6-.2-10 .8z" fill={color} />;
    default:
      return null;
  }
}

function Extra({ kind, accent }: { kind: AvatarExtra; accent: string }) {
  switch (kind) {
    case 'faixa':
      return <path d="M30.5 36c8-5 31-5 39 0" fill="none" stroke={accent} strokeWidth="4.5" />;
    case 'oculos':
      return (
        <g stroke="#111827" strokeWidth="2" fill="#f59e0b99">
          <rect x="35" y="40" width="13" height="10" rx="4.5" />
          <rect x="52" y="40" width="13" height="10" rx="4.5" />
          <path d="M48 44h4M35 44l-5-1M65 44l5-1" />
        </g>
      );
    case 'capacete':
      return (
        <g>
          <path d="M28 42c-1-17 8-27 22-27s23 10 22 27c-5-7-12-9-22-9s-17 2-22 9z" fill="#111827" />
          <path d="M30 40c0 12 3 21 9 26M70 40c0 12-3 21-9 26" stroke="#111827" strokeWidth="2.4" fill="none" />
        </g>
      );
    case 'boina':
      return (
        <g>
          <path d="M28 33c0-12 9-18 22-18s22 6 22 18c-12-4-32-4-44 0z" fill="#1f2937" />
          <path d="M31 34c10-5 28-5 38 0 2 2-2 4-6 3-8-2-18-2-26 0-4 1-8-1-6-3z" fill="#0b1220" />
        </g>
      );
    case 'mascara':
      return <path d="M31 40c10-4 28-4 38 0 1 8-3 13-10 12-4-1-6-3-9-3s-5 2-9 3c-7 1-11-4-10-12z" fill="#111827" opacity="0.92" />;
  }
}

export function PlayerAvatar({ look, size = 96, className = '' }: { look: AvatarLook; size?: number; className?: string }) {
  const skin = SKIN[look.skin % SKIN.length]!;
  const hair = HAIR[look.hairColor % HAIR.length]!;
  const [kit1, kit2] = look.kit;
  // barba de quem descolore o cabelo continua escura
  const beard = look.hairColor === 5 ? HAIR[0]! : hair;
  const masked = look.extra === 'mascara';
  // em peles escuras, o branco dos olhos e a boca mais escura mantêm o rosto legível
  const dark = look.skin % SKIN.length >= 4;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <HairBack style={look.hair} color={hair} />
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
      <Hair style={look.hair} color={hair} skin={skin} />
      <Beard style={look.beard} color={beard} />
      {masked && <Extra kind="mascara" accent={kit2} />}
      {/* sobrancelhas, olhos, sorriso */}
      {!masked && <path d="M39 39h7M54 39h7" stroke={dark ? '#120a06' : '#2a1a10'} strokeWidth="2.4" strokeLinecap="round" />}
      {(masked || dark) && (
        <g fill="#fff">
          <ellipse cx="42.5" cy="45" rx="4" ry="3.2" />
          <ellipse cx="57.5" cy="45" rx="4" ry="3.2" />
        </g>
      )}
      <circle cx="42.5" cy="45" r="2.6" fill="#1a1a1a" />
      <circle cx="57.5" cy="45" r="2.6" fill="#1a1a1a" />
      <circle cx="43.3" cy="44.2" r="0.8" fill="#fff" />
      <circle cx="58.3" cy="44.2" r="0.8" fill="#fff" />
      <path d="M50 47v5" stroke="#00000033" strokeWidth="2" strokeLinecap="round" />
      <path d="M43 57c4 4 10 4 14 0" fill="none" stroke={look.beard === 2 ? '#f3d9cb' : dark ? '#2b0f08' : '#5b2b1a'} strokeWidth="2.4" strokeLinecap="round" />
      {look.extra && !masked && <Extra kind={look.extra} accent={kit2} />}
    </svg>
  );
}
