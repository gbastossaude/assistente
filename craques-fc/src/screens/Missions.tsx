import { useReadyGame } from '@/store/game-store.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { ACHIEVEMENTS, DAILY_MISSIONS, type Reward } from '@/domain/progression.ts';
import { PACKS } from '@/domain/packs.ts';

function RewardLabel({ r }: { r: Reward }) {
  return <span className="text-xs font-bold text-gold-300">🎁 {[r.coins ? `${r.coins.toLocaleString('pt-BR')} moedas` : '', r.pack ? PACKS[r.pack].name : ''].filter(Boolean).join(' + ')}</span>;
}

export default function Missions() {
  const { state, run, busy } = useReadyGame();
  return (
    <div className="space-y-4">
      <PageHeader title="Missões" subtitle="Novas missões todos os dias" />
      <Panel>
        <SectionTitle>Missões de hoje</SectionTitle>
        <ul className="space-y-2">
          {state.missions.map((mp) => {
            const def = DAILY_MISSIONS.find((d) => d.id === mp.missionId);
            if (!def) return null;
            const done = mp.progress >= def.target;
            return (
              <li key={mp.missionId} className="flex items-center gap-3 rounded-2xl bg-black/25 p-3">
                <span className="text-3xl">{def.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{def.title}</p>
                  <RewardLabel r={def.reward} />
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/40">
                    <div className="h-full bg-pitch-400" style={{ width: `${(mp.progress / def.target) * 100}%` }} />
                  </div>
                </div>
                {mp.claimed ? (
                  <span className="text-sm font-bold text-pitch-400">✓</span>
                ) : (
                  <Button size="sm" disabled={!done || busy} onClick={() => run((b) => b.claimMission(mp.missionId), { success: 'Recompensa resgatada!' })}>
                    {done ? 'Pegar' : `${mp.progress}/${def.target}`}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel>
        <SectionTitle>Conquistas</SectionTitle>
        <ul className="space-y-2">
          {ACHIEVEMENTS.map((a) => {
            const st = state.achievements[a.id];
            return (
              <li key={a.id} className={`flex items-center gap-3 rounded-2xl p-3 ${st ? 'bg-gold-500/10' : 'bg-black/25 opacity-75'}`}>
                <span className={`text-3xl ${st ? '' : 'grayscale'}`}>{a.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{a.title}</p>
                  <p className="text-xs text-graphite-300">{a.description}</p>
                  <RewardLabel r={a.reward} />
                </div>
                {!st ? (
                  <span className="text-xs font-bold text-graphite-500">🔒</span>
                ) : st.claimed ? (
                  <span className="text-sm font-bold text-pitch-400">✓</span>
                ) : (
                  <Button size="sm" disabled={busy} onClick={() => run((b) => b.claimAchievement(a.id), { success: 'Conquista resgatada!' })}>
                    Pegar
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
