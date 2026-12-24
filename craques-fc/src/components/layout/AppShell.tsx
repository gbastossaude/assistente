import { NavLink, Outlet, useLocation } from 'react-router';
import { motion } from 'framer-motion';
import { useReadyGame } from '@/store/game-store.tsx';
import { Coins } from '@/components/ui/Coins.tsx';
import { Crest } from '@/components/Crest.tsx';

const NAV = [
  { to: '/', label: 'Início', icon: '🏠', end: true },
  { to: '/escalacao', label: 'Time', icon: '📋' },
  { to: '/partidas', label: 'Jogar', icon: '⚽', main: true },
  { to: '/mercado', label: 'Mercado', icon: '🔁' },
  { to: '/album', label: 'Álbum', icon: '📒' },
];

export function AppShell() {
  const { state, mode, ledgerOk } = useReadyGame();
  const location = useLocation();
  return (
    <div className="stadium-bg flex min-h-dvh flex-col">
      <header className="safe-top sticky top-0 z-30 border-b border-white/5 bg-navy-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-2">
          <NavLink to="/clube" className="flex min-w-0 items-center gap-2" aria-label="Meu clube">
            <Crest identity={state.club} size={36} />
            <span className="truncate font-display text-lg font-extrabold uppercase">{state.club.name}</span>
          </NavLink>
          <div className="ml-auto flex items-center gap-2">
            <NavLink to="/carteira" className="rounded-full bg-black/40 px-3 py-1 text-gold-300" aria-label={`Carteira: ${state.wallet.balance} moedas`}>
              <Coins value={state.wallet.balance} />
            </NavLink>
            <NavLink to="/mais" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg" aria-label="Mais opções">
              ☰
            </NavLink>
          </div>
        </div>
        {(mode === 'local' || !ledgerOk) && (
          <div className={`px-4 py-1 text-center text-[11px] font-semibold ${ledgerOk ? 'bg-navy-800 text-graphite-300' : 'bg-red-700 text-white'}`}>
            {ledgerOk ? 'Modo demonstração · progresso salvo neste aparelho · dados de jogadores fictícios' : '⚠️ Os registros de moedas deste aparelho foram alterados fora do jogo.'}
          </div>
        )}
      </header>

      <motion.main key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </motion.main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/95 backdrop-blur" aria-label="Navegação principal">
        <ul className="mx-auto flex max-w-2xl items-end justify-around px-2 pt-1">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  n.main
                    ? `-mt-6 flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-navy-950 bg-gradient-to-b from-pitch-400 to-pitch-700 text-2xl shadow-lg ${isActive ? 'ring-2 ring-gold-400' : ''}`
                    : `flex w-16 flex-col items-center gap-0.5 rounded-xl py-1 text-xl ${isActive ? 'text-gold-400' : 'text-graphite-300'}`
                }
              >
                <span aria-hidden="true">{n.icon}</span>
                <span className={`font-display text-[11px] font-bold uppercase ${n.main ? 'text-white' : ''}`}>{n.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
