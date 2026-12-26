import { Link, useNavigate } from 'react-router';
import { clubXpForLevel, levelUpRarity } from '@/domain/economy.ts';
import { RARITY_LABEL } from '@/domain/rarity.ts';
import { COMPETITIONS } from '@/domain/championship.ts';
import { TRAINING_RULES, trainingOf } from '@/domain/training.ts';
import { useInstall } from '@/services/install.ts';
import { motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { useSquadInfo } from '@/hooks/useDerived.ts';
import { Crest } from '@/components/Crest.tsx';
import { Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { PackArt } from '@/components/PackArt.tsx';
import { DAILY_MISSIONS, ACHIEVEMENTS } from '@/domain/progression.ts';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-black/30 px-2 py-2">
      <span className="font-display text-2xl font-extrabold leading-none text-white">{value}</span>
      <span className="text-[10px] font-bold uppercase tracking-wider text-graphite-300">{label}</span>
    </div>
  );
}

export function Dashboard() {
  const { state, catalog, run } = useReadyGame();
  const { overall, chemistry } = useSquadInfo();
  const navigate = useNavigate();
  const xpNeeded = clubXpForLevel(state.club.level);
  const missionsReady = state.missions.filter((m) => !m.claimed && m.progress >= (DAILY_MISSIONS.find((d) => d.id === m.missionId)?.target ?? Infinity)).length;
  const achievementsReady = Object.entries(state.achievements).filter(([, a]) => !a.claimed).length;
  const albumCount = Object.keys(state.album).length;
  const albumTotal = catalog.collectible.length;
  const last = state.matches[0];
  const activeChamps = COMPETITIONS.filter((c) => state.championships?.[c.id]?.finished === false);
  const trainingsLeft = Math.max(0, TRAINING_RULES.perDay - trainingOf(state, new Date()).trained.length);
  const install = useInstall();

  return (
    <div className="space-y-4">
      {/* Hero do clube */}
      <motion.section initial={{ scale: 0.97, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative overflow-hidden rounded-3xl border border-gold-500/30 bg-gradient-to-br from-navy-700 via-navy-800 to-pitch-700 p-4">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/20 blur-3xl" />
        <div className="flex items-center gap-4">
          <Crest identity={state.club} size={84} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-300">Técnico {state.profile.nickname}</p>
            <h1 className="truncate font-display text-3xl font-extrabold uppercase leading-none">{state.club.name}</h1>
            <div className="mt-2 flex items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-gold-500 px-2 py-0.5 text-navy-950">Nível {state.club.level}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/40" aria-label={`XP ${state.club.xp} de ${xpNeeded}`}>
                <div className="h-full rounded-full bg-gradient-to-r from-pitch-400 to-gold-400" style={{ width: `${Math.min(100, (state.club.xp / xpNeeded) * 100)}%` }} />
              </div>
            </div>
            <p className="mt-1 text-xs text-graphite-200">
              🎁 Faltam {xpNeeded - state.club.xp} XP para ganhar uma figurinha <b className="text-gold-300">{RARITY_LABEL[levelUpRarity(state.club.level + 1)]}</b>
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          <Stat label="Overall" value={overall} />
          <Stat label="Química" value={chemistry} />
          <Stat label="Vitórias" value={state.stats.wins} />
          <Stat label="Jogos" value={state.stats.played} />
        </div>
        <Button size="lg" variant="green" className="mt-4 w-full" onClick={() => navigate('/partidas')}>
          ⚽ Jogar partida
        </Button>
      </motion.section>

      {!install.standalone && !install.justInstalled && (
        <Link to="/celular" className="block rounded-2xl bg-pitch-500/20 px-4 py-3 text-center text-sm font-bold text-pitch-300" data-testid="dashboard-instalar">
          📲 Baixar o jogo no celular ›
        </Link>
      )}

      {/* Pacotes */}
      {state.packs.length > 0 && (
        <Panel className="border-gold-500/40">
          <div className="flex items-center gap-4">
            <PackArt type={state.packs[0]!.type} size={70} />
            <div className="flex-1">
              <p className="font-display text-2xl font-extrabold uppercase leading-none text-gold-gradient">{state.packs.length === 1 ? '1 pacote para abrir!' : `${state.packs.length} pacotes para abrir!`}</p>
              <p className="text-sm text-graphite-300">Eles estão esperando no seu Álbum.</p>
            </div>
            <Button onClick={() => navigate('/album?aba=pacotes')}>Abrir</Button>
          </div>
        </Panel>
      )}

      {/* Quiz Escolar */}
      <Link to="/quiz" className="block" data-testid="dashboard-quiz">
        <Panel className="border-epic-500/40 bg-gradient-to-br from-epic-500/20 to-navy-800/60">
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden>🧠</span>
            <div className="flex-1">
              <p className="font-display text-2xl font-extrabold uppercase leading-none">Quiz Escolar</p>
              <p className="text-sm text-graphite-300">Português, Matemática e Ciências. Acerte 3 de 5 e ganhe um jogador, até Lendário!</p>
            </div>
            <span className="font-display text-3xl text-gold-400" aria-hidden>›</span>
          </div>
        </Panel>
      </Link>

      {/* Pênaltis */}
      <Link to="/penaltis" className="block" data-testid="dashboard-penaltis">
        <Panel className="border-pitch-500/40 bg-gradient-to-br from-pitch-500/25 to-navy-800/60">
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden>🥅</span>
            <div className="flex-1">
              <p className="font-display text-2xl font-extrabold uppercase leading-none">Pênaltis</p>
              <p className="text-sm text-graphite-300">Bata e defenda! Vença a disputa e ganhe moedas.</p>
            </div>
            <span className="font-display text-3xl text-gold-400" aria-hidden>›</span>
          </div>
        </Panel>
      </Link>

      {/* Campeonatos, treino e estádio */}
      <Link to="/campeonatos" className="block" data-testid="dashboard-campeonatos">
        <Panel className="border-gold-500/40 bg-gradient-to-br from-gold-500/20 to-navy-800/60">
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden>🏆</span>
            <div className="flex-1">
              <p className="font-display text-2xl font-extrabold uppercase leading-none">Campeonatos</p>
              <p className="text-sm text-graphite-300">
                {activeChamps.length > 0 ? `Em andamento: ${activeChamps.map((c) => c.name).join(', ')}` : 'Copa do Bairro, Liga Nacional, Mundial e mais!'}
              </p>
            </div>
            <span className="font-display text-3xl text-gold-400" aria-hidden>›</span>
          </div>
        </Panel>
      </Link>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/treinamento" className="panel rounded-3xl p-4">
          <p className="text-3xl">🏋️</p>
          <p className="font-display text-xl font-extrabold uppercase">Treinamento</p>
          <p className="text-xs text-graphite-300">{trainingsLeft > 0 ? `${trainingsLeft} treinos hoje` : 'Volte amanhã'}</p>
        </Link>
        <Link to="/estadio" className="panel rounded-3xl p-4">
          <p className="text-3xl">🏟️</p>
          <p className="font-display text-xl font-extrabold uppercase">Estádio</p>
          <p className="text-xs text-graphite-300">Nível {state.stadium.level} · {state.stadium.capacity.toLocaleString('pt-BR')} lugares</p>
        </Link>
      </div>

      {/* Missões */}
      <Panel>
        <SectionTitle right={<Link to="/missoes" className="text-sm font-bold text-gold-400">Ver todas ›</Link>}>Missões do dia</SectionTitle>
        <ul className="space-y-2">
          {state.missions.slice(0, 3).map((mp) => {
            const def = DAILY_MISSIONS.find((d) => d.id === mp.missionId);
            if (!def) return null;
            const done = mp.progress >= def.target;
            return (
              <li key={mp.missionId} className="flex items-center gap-3 rounded-2xl bg-black/25 p-2">
                <span className="text-2xl">{def.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{def.title}</p>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
                    <div className="h-full bg-pitch-400" style={{ width: `${(mp.progress / def.target) * 100}%` }} />
                  </div>
                </div>
                {mp.claimed ? (
                  <span className="text-xs font-bold text-pitch-400">✓ Feito</span>
                ) : done ? (
                  <Button size="sm" onClick={() => run((b) => b.claimMission(mp.missionId), { success: 'Recompensa resgatada!' })}>
                    Pegar
                  </Button>
                ) : (
                  <span className="font-display text-sm font-bold text-graphite-300">
                    {mp.progress}/{def.target}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {missionsReady + achievementsReady > 0 && (
          <Link to="/missoes" className="mt-3 block rounded-2xl bg-gold-500/15 p-2 text-center text-sm font-bold text-gold-300">
            🎉 Você tem {missionsReady + achievementsReady} recompensa(s) esperando!
          </Link>
        )}
      </Panel>

      {/* Atalhos */}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/escalacao" className="panel rounded-3xl p-4">
          <p className="text-3xl">📋</p>
          <p className="font-display text-xl font-extrabold uppercase">Escalação</p>
          <p className="text-xs text-graphite-300">Formação {state.lineup.formationId}</p>
        </Link>
        <Link to="/mercado" className="panel rounded-3xl p-4">
          <p className="text-3xl">🔁</p>
          <p className="font-display text-xl font-extrabold uppercase">Mercado</p>
          <p className="text-xs text-graphite-300">Contrate novos craques</p>
        </Link>
        <Link to="/album" className="panel rounded-3xl p-4">
          <p className="text-3xl">📒</p>
          <p className="font-display text-xl font-extrabold uppercase">Álbum</p>
          <p className="text-xs text-graphite-300">
            {albumCount}/{albumTotal} figurinhas
          </p>
        </Link>
        <Link to="/elenco" className="panel rounded-3xl p-4">
          <p className="text-3xl">👕</p>
          <p className="font-display text-xl font-extrabold uppercase">Elenco</p>
          <p className="text-xs text-graphite-300">{state.cards.length} jogadores</p>
        </Link>
      </div>

      {/* Última partida */}
      {last && (
        <Panel>
          <SectionTitle right={<Link to="/historico" className="text-sm font-bold text-gold-400">Histórico ›</Link>}>Última partida</SectionTitle>
          <div className="flex items-center justify-between">
            <p className="font-display text-lg font-bold uppercase">{state.club.shortName}</p>
            <p className={`font-display text-4xl font-extrabold ${last.outcome === 'vitoria' ? 'text-pitch-400' : last.outcome === 'derrota' ? 'text-red-400' : 'text-white'}`}>
              {last.goalsFor} x {last.goalsAgainst}
            </p>
            <p className="max-w-[40%] truncate text-right font-display text-lg font-bold uppercase">{last.opponentName}</p>
          </div>
          <p className="mt-1 text-center text-xs text-graphite-300">Craque do jogo: {last.mvpName}</p>
        </Panel>
      )}

      <p className="text-center text-[11px] text-graphite-500">{ACHIEVEMENTS.length} conquistas para desbloquear · clubes e ligas fictícios · jogadores reais com atributos estimados</p>
    </div>
  );
}
