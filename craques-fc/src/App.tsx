import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { ToastProvider } from '@/components/ui/Toast.tsx';
import { GameProvider, useGame } from '@/store/game-store.tsx';
import type { GameBackend } from '@/services/backend.ts';
import { AppShell } from '@/components/layout/AppShell.tsx';
import { Splash } from '@/components/layout/Splash.tsx';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary.tsx';
import { PlayTimeGuard } from '@/components/layout/PlayTimeGuard.tsx';
import { Onboarding } from '@/screens/Onboarding.tsx';
import { Dashboard } from '@/screens/Dashboard.tsx';

const Club = lazy(() => import('@/screens/Club.tsx'));
const Squad = lazy(() => import('@/screens/Squad.tsx'));
const LineupScreen = lazy(() => import('@/screens/Lineup.tsx'));
const Album = lazy(() => import('@/screens/Album.tsx'));
const Market = lazy(() => import('@/screens/Market.tsx'));
const Wallet = lazy(() => import('@/screens/Wallet.tsx'));
const Matches = lazy(() => import('@/screens/Matches.tsx'));
const MatchPlay = lazy(() => import('@/screens/MatchPlay.tsx'));
const Missions = lazy(() => import('@/screens/Missions.tsx'));
const History = lazy(() => import('@/screens/History.tsx'));
const Guardian = lazy(() => import('@/screens/Guardian.tsx'));
const More = lazy(() => import('@/screens/More.tsx'));
const Quiz = lazy(() => import('@/screens/Quiz.tsx'));
const Training = lazy(() => import('@/screens/Training.tsx'));
const Stadium = lazy(() => import('@/screens/Stadium.tsx'));
const Championships = lazy(() => import('@/screens/Championships.tsx'));
const Phone = lazy(() => import('@/screens/Phone.tsx'));
const Penalty = lazy(() => import('@/screens/Penalty.tsx'));

function Root() {
  const { status, bootError, reboot } = useGame();
  if (status === 'booting') return <Splash />;
  if (status === 'error')
    return (
      <Splash>
        <p className="max-w-xs text-center text-sm text-red-300">Não foi possível carregar o jogo: {bootError}</p>
        <button type="button" onClick={reboot} className="rounded-xl bg-gold-500 px-4 py-2 font-display font-bold uppercase text-navy-950">
          Tentar de novo
        </button>
      </Splash>
    );
  if (status === 'needs-club') return <Onboarding />;
  return (
    <PlayTimeGuard>
      <Suspense fallback={<Splash compact />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="clube" element={<Club />} />
            <Route path="elenco" element={<Squad />} />
            <Route path="escalacao" element={<LineupScreen />} />
            <Route path="album" element={<Album />} />
            <Route path="mercado" element={<Market />} />
            <Route path="carteira" element={<Wallet />} />
            <Route path="partidas" element={<Matches />} />
            <Route path="missoes" element={<Missions />} />
            <Route path="quiz" element={<Quiz />} />
            <Route path="penaltis" element={<Penalty />} />
            <Route path="campeonatos" element={<Championships />} />
            <Route path="treinamento" element={<Training />} />
            <Route path="estadio" element={<Stadium />} />
            <Route path="celular" element={<Phone />} />
            <Route path="historico" element={<History />} />
            <Route path="responsavel" element={<Guardian />} />
            <Route path="mais" element={<More />} />
          </Route>
          <Route path="partidas/jogo" element={<MatchPlay />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </PlayTimeGuard>
  );
}

export function App({ backendOverride }: { backendOverride?: GameBackend }) {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <GameProvider backendOverride={backendOverride}>
          <BrowserRouter>
            <Root />
          </BrowserRouter>
        </GameProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
