import { comparePlayers } from '@/domain/squad.ts';
import type { CatalogPlayer } from '@/domain/types.ts';
import { ATTR_LABEL } from './AttributeBars.tsx';
import { PlayerCard } from './PlayerCard.tsx';
import { Coins } from './ui/Coins.tsx';

/** Comparação lado a lado de dois jogadores. */
export function ComparePlayers({ a, b, overallA, overallB }: { a: CatalogPlayer; b: CatalogPlayer; overallA?: number; overallB?: number }) {
  const rows = comparePlayers(a, b);
  const oa = overallA ?? a.overall;
  const ob = overallB ?? b.overall;
  const win = (x: number, y: number) => (x > y ? 'text-pitch-400' : x < y ? 'text-red-400' : 'text-white');
  return (
    <div className="space-y-3">
      <div className="flex justify-around">
        <PlayerCard player={a} overall={oa} size="sm" />
        <PlayerCard player={b} overall={ob} size="sm" />
      </div>
      <table className="w-full text-sm">
        <tbody>
          <tr className="border-b border-white/10">
            <td className={`py-1 text-center font-display text-xl font-bold ${win(oa, ob)}`}>{oa}</td>
            <td className="text-center text-graphite-300">Overall</td>
            <td className={`text-center font-display text-xl font-bold ${win(ob, oa)}`}>{ob}</td>
          </tr>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-white/5">
              <td className={`py-1 text-center font-display text-lg font-bold ${win(r.a, r.b)}`}>{r.a}</td>
              <td className="text-center text-graphite-300">{ATTR_LABEL[r.key]}</td>
              <td className={`text-center font-display text-lg font-bold ${win(r.b, r.a)}`}>{r.b}</td>
            </tr>
          ))}
          <tr>
            <td className="py-1 text-center">{a.category === 'historico' ? 'Lenda' : `${a.age} anos`}</td>
            <td className="text-center text-graphite-300">Idade</td>
            <td className="text-center">{b.category === 'historico' ? 'Lenda' : `${b.age} anos`}</td>
          </tr>
          <tr>
            <td className="py-1 text-center">{a.potential}</td>
            <td className="text-center text-graphite-300">Potencial</td>
            <td className="text-center">{b.potential}</td>
          </tr>
          <tr>
            <td className="py-1 text-center text-gold-300">
              <Coins value={a.marketValue} size={14} />
            </td>
            <td className="text-center text-graphite-300">Valor</td>
            <td className="text-center text-gold-300">
              <Coins value={b.marketValue} size={14} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
