/** Ilustração original do estádio: ganha arquibancadas, refletores e cobertura conforme o nível. */
export function StadiumArt({ level, primary, secondary }: { level: number; primary: string; secondary: string }) {
  const tiers = Math.min(4, Math.ceil(level / 2));
  const lights = level >= 2 ? (level >= 5 ? 4 : 2) : 0;
  const lightX = lights === 4 ? [22, 98, 222, 298] : [28, 292];
  return (
    <svg viewBox="0 0 320 170" className="w-full rounded-2xl" role="img" aria-label={`Ilustração do estádio no nível ${level}`}>
      <defs>
        <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1530" />
          <stop offset="1" stopColor="#1f3874" />
        </linearGradient>
      </defs>
      <rect width="320" height="170" fill="url(#st-sky)" />
      {[30, 80, 150, 210, 270].map((x, i) => (
        <circle key={x} cx={x} cy={12 + (i % 3) * 9} r="1.2" fill="#fff" opacity="0.7" />
      ))}
      <rect y="128" width="320" height="42" fill="#0e6b3a" />
      {/* arquibancadas: cada andar é um arco com torcedores */}
      {Array.from({ length: tiers }, (_, i) => {
        const t = tiers - 1 - i;
        const inset = 46 - t * 12;
        const top = 104 - t * 18;
        return (
          <g key={t}>
            <path d={`M${inset} 132 L${inset + 10} ${top} H${310 - inset} L${320 - inset} 132 Z`} fill={t % 2 ? secondary : primary} stroke="#ffffff55" />
            {Array.from({ length: Math.floor((300 - inset * 2) / 9) }, (_, k) => (
              <circle key={k} cx={inset + 16 + k * 9} cy={top + 7 + (k % 2) * 4} r="2" fill={['#f5dc8a', '#fff', '#e0a37a', '#8d5a3b'][k % 4]} />
            ))}
          </g>
        );
      })}
      {level >= 7 && <path d="M14 46 Q160 4 306 46 L296 54 Q160 18 24 54 Z" fill="#d6d9df" />}
      {level === 8 && <path d="M160 6 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#d4af37" />}
      {/* campo */}
      <path d="M60 132 H260 L296 170 H24 Z" fill="#19a05a" />
      <path d="M160 132 V170 M72 134 H248 L278 168 H42 Z" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.8" />
      <ellipse cx="160" cy="149" rx="22" ry="7" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.8" />
      {lightX.slice(0, lights).map((x) => (
        <g key={x}>
          <rect x={x - 1.5} y="30" width="3" height="100" fill="#8e94a1" />
          <rect x={x - 11} y="22" width="22" height="11" rx="2" fill="#fff5c8" />
          <ellipse cx={x} cy="28" rx="24" ry="13" fill="#fff5c8" opacity="0.22" />
        </g>
      ))}
    </svg>
  );
}
