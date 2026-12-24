import type { ReactNode } from 'react';

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`panel rounded-3xl p-4 ${className}`}>{children}</section>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-gold-400">{children}</h2>
      {right}
    </div>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-4xl font-extrabold uppercase leading-none text-gold-gradient">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-graphite-300">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Pill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${className}`}>{children}</span>;
}

export function EmptyState({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-white/15 p-6 text-center">
      <div className="text-5xl">{icon}</div>
      <p className="font-display text-xl font-bold uppercase">{title}</p>
      <p className="text-sm text-graphite-300">{text}</p>
      {action}
    </div>
  );
}
