import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { PageHeader, Panel } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Sheet } from '@/components/ui/Sheet.tsx';
import { PlayerCard } from '@/components/PlayerCard.tsx';
import { cardAttributes } from '@/domain/squad.ts';
import { ATTRIBUTE_LABEL, TRAINING_EFFECT, TRAINING_RULES, trainingOf, type TrainingResult } from '@/domain/training.ts';
import { ATTRIBUTE_KEYS, type Attributes } from '@/domain/types.ts';

const ATTR_ICON: Record<keyof Attributes, string> = { velocidade: '💨', finalizacao: '🎯', passe: '🤝', drible: '🌀', defesa: '🛡️', fisico: '💪' };
/** tempo (ms) para o marcador ir e voltar */
const PERIOD = 1700;

/** Posição do marcador (0–100) num instante: vai e volta sem parar. */
function markerAt(ms: number): number {
  const t = (ms % PERIOD) / PERIOD;
  return (t < 0.5 ? t * 2 : 2 - t * 2) * 100;
}

function AimBar({ onStop, busy }: { onStop: (accuracy: number) => void; busy: boolean }) {
  const marker = useRef<HTMLDivElement>(null);
  const start = useRef(0);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (stopped) return;
    start.current = performance.now();
    let id = 0;
    const tick = (now: number) => {
      if (marker.current) marker.current.style.left = `${markerAt(Math.max(0, now - start.current))}%`;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [stopped]);
  return (
    <div className="space-y-5 py-2">
      <div className="relative h-12 overflow-hidden rounded-2xl border border-white/20 bg-red-600/60" aria-hidden="true">
        <div className="absolute inset-y-0 left-1/4 right-1/4 bg-yellow-500/80" />
        <div className="absolute inset-y-0 left-[42.5%] right-[42.5%] bg-pitch-400" />
        <div ref={marker} className="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded bg-white shadow-[0_0_10px_#fff]" style={{ left: '0%' }} />
      </div>
      <Button
        size="lg"
        variant="green"
        className="w-full"
        disabled={stopped || busy}
        data-testid="training-stop"
        onClick={() => {
          const pos = markerAt(performance.now() - start.current);
          setStopped(true);
          onStop(Math.max(0, Math.round(100 - Math.abs(pos - 50) * 2)));
        }}
      >
        ⚽ Agora!
      </Button>
      <p className="text-center text-xs text-graphite-300">Toque quando a linha branca passar pelo verde.</p>
    </div>
  );
}

export default function Training() {
  const { state, run, busy } = useReadyGame();
  const { resolved } = useSquadInfo();
  const [cardId, setCardId] = useState<string | null>(null);
  const [attr, setAttr] = useState<keyof Attributes | null>(null);
  const [result, setResult] = useState<TrainingResult | null>(null);
  const today = trainingOf(state, new Date());
  const left = Math.max(0, TRAINING_RULES.perDay - today.trained.length);
  const starters = new Set(state.lineup.starters);
  const list = [...resolved.values()].sort((a, b) => Number(starters.has(b.card.id)) - Number(starters.has(a.card.id)) || b.overall - a.overall);
  const rc = cardId ? resolved.get(cardId) : undefined;
  const close = () => {
    setCardId(null);
    setAttr(null);
    setResult(null);
  };
  const attrs = rc ? cardAttributes(rc.player, rc.card) : null;

  return (
    <div className="space-y-4">
      <PageHeader title="Treinamento" subtitle="Deixe seus jogadores mais fortes" right={<span className="rounded-full bg-black/40 px-3 py-1 text-sm font-bold" data-testid="training-left">{left} de {TRAINING_RULES.perDay} hoje</span>} />
      <Panel>
        <ol className="space-y-1 text-sm">
          <li>1️⃣ Escolha um jogador.</li>
          <li>2️⃣ Escolha o que ele vai treinar.</li>
          <li>3️⃣ Pare a linha no verde para um treino perfeito!</li>
        </ol>
        <p className="mt-2 text-xs text-graphite-300">Cada jogador treina uma vez por dia. Os pontos ganhos valem nas partidas, até +{TRAINING_RULES.maxPerAttribute} em cada atributo.</p>
      </Panel>
      {left === 0 && <p className="rounded-2xl bg-gold-500/15 p-3 text-center text-sm font-bold text-gold-200">🌙 Os treinos de hoje acabaram. Volte amanhã!</p>}
      <ul className="space-y-2">
        {list.map(({ card, player, overall }) => {
          const rested = !today.trained.includes(card.id);
          return (
            <li key={card.id} className="panel flex items-center gap-3 rounded-2xl p-3">
              <span className="w-10 text-center font-display text-2xl font-extrabold text-gold-300">{overall}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-bold uppercase leading-tight">{player.name}</p>
                <p className="text-xs text-graphite-300">
                  {player.position} · Nível {card.level}
                  {starters.has(card.id) ? ' · Titular' : ''}
                </p>
              </div>
              <Button size="sm" variant="green" disabled={busy || left === 0 || !rested} onClick={() => setCardId(card.id)}>
                {rested ? 'Treinar' : 'Descansa'}
              </Button>
            </li>
          );
        })}
      </ul>

      <Sheet open={!!rc} onClose={close} title={result ? TRAINING_EFFECT[result.quality].label : rc ? rc.player.name : ''}>
        {rc && attrs && result ? (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3 text-center" data-testid="training-result">
            <PlayerCard player={{ ...rc.player, attributes: attrs }} overall={rc.overall} level={rc.card.level} size="md" />
            <p className="font-display text-2xl font-extrabold uppercase text-pitch-400">
              {ATTR_ICON[result.attribute]} {ATTRIBUTE_LABEL[result.attribute]} +{result.points}
            </p>
            <p className="text-sm text-graphite-200">e +{result.xp} XP para {rc.player.name}</p>
            {result.levelAfter > result.levelBefore && <p className="font-bold text-gold-300">🎉 Subiu para o nível {result.levelAfter}!</p>}
            <Button className="w-full" onClick={close}>
              Continuar
            </Button>
          </motion.div>
        ) : rc && attrs && attr ? (
          <div className="space-y-3">
            <p className="text-center text-sm">
              {ATTR_ICON[attr]} Treinando <b>{ATTRIBUTE_LABEL[attr]}</b>
            </p>
            <AimBar
              busy={busy}
              onStop={async (accuracy) => {
                const r = await run((b) => b.trainCard(rc.card.id, attr, accuracy), { pick: (x) => x.state });
                if (r) setResult(r.result);
                else close();
              }}
            />
          </div>
        ) : rc && attrs ? (
          <div className="space-y-2">
            <p className="text-sm text-graphite-300">O que {rc.player.name} vai treinar?</p>
            {ATTRIBUTE_KEYS.map((k) => {
              const gained = rc.card.training?.[k] ?? 0;
              const max = gained >= TRAINING_RULES.maxPerAttribute;
              return (
                <button key={k} type="button" disabled={max} onClick={() => setAttr(k)} className="flex w-full items-center gap-3 rounded-2xl bg-white/5 p-3 text-left disabled:opacity-50">
                  <span className="text-2xl" aria-hidden="true">{ATTR_ICON[k]}</span>
                  <span className="flex-1 font-display text-lg font-bold uppercase">{ATTRIBUTE_LABEL[k]}</span>
                  {gained > 0 && <span className="text-xs font-bold text-pitch-400">{max ? 'máximo' : `+${gained}`}</span>}
                  <span className="font-display text-2xl font-extrabold">{attrs[k]}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </Sheet>
      <p className="text-center text-[11px] text-graphite-500">Treinos feitos até hoje: {today.total}</p>
    </div>
  );
}
