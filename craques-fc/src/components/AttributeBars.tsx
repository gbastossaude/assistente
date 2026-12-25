import { ATTRIBUTE_LABEL } from '@/domain/training.ts';
import { ATTRIBUTE_KEYS, type Attributes } from '@/domain/types.ts';

export const ATTR_LABEL = ATTRIBUTE_LABEL;

function color(v: number) {
  return v >= 85 ? 'bg-gold-400' : v >= 75 ? 'bg-pitch-400' : v >= 60 ? 'bg-sky-400' : 'bg-graphite-500';
}

/** `trained`: pontos ganhos em treino, já somados em `attributes` (mostrados em verde). */
export function AttributeBars({ attributes, trained }: { attributes: Attributes; trained?: Partial<Attributes> }) {
  return (
    <ul className="space-y-1.5">
      {ATTRIBUTE_KEYS.map((k) => (
        <li key={k} className="flex items-center gap-2 text-sm">
          <span className="w-24 text-graphite-300">{ATTR_LABEL[k]}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/40">
            <div className={`h-full rounded-full ${color(attributes[k])}`} style={{ width: `${attributes[k]}%` }} />
          </div>
          {trained && <span className="w-6 text-right text-xs font-bold text-pitch-400">{trained[k] ? `+${trained[k]}` : ''}</span>}
          <span className="w-7 text-right font-display text-lg font-bold">{attributes[k]}</span>
        </li>
      ))}
    </ul>
  );
}
