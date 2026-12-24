export function CoinIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="inline-block shrink-0">
      <circle cx="12" cy="12" r="11" fill="#b8901f" />
      <circle cx="12" cy="12" r="9" fill="#e9c75a" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#b8901f" strokeWidth="1.5" />
      <path d="M12 7.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#fff7d1" />
    </svg>
  );
}

export function Coins({ value, className = '', size = 18 }: { value: number; className?: string; size?: number }) {
  return (
    <span className={`inline-flex items-center gap-1 font-display font-bold tabular-nums ${className}`}>
      <CoinIcon size={size} />
      {value.toLocaleString('pt-BR')}
    </span>
  );
}
