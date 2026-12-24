/**
 * Estado global do jogo na interface.
 * A interface nunca altera o GameState sozinha: chama o backend e exibe o estado devolvido.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Catalog } from '@/domain/catalog/index.ts';
import { isGameError } from '@/domain/errors.ts';
import type { GameState } from '@/domain/types.ts';
import type { GameBackend } from '@/services/backend.ts';
import { LocalBackend } from '@/services/local-backend.ts';
import { LocalGuardian, type GuardianService } from '@/services/guardian.ts';
import { useToast } from '@/components/ui/Toast.tsx';

type Status = 'booting' | 'needs-club' | 'ready' | 'error';

interface GameContextValue {
  status: Status;
  bootError: string | null;
  backend: GameBackend | null;
  guardian: GuardianService;
  catalog: Catalog | null;
  state: GameState | null;
  ledgerOk: boolean;
  busy: boolean;
  /** executa uma ação no backend com feedback (carregando/erro) e atualiza o estado */
  run: <T>(action: (b: GameBackend) => Promise<T>, opts?: { success?: string; pick?: (r: T) => GameState | null }) => Promise<T | undefined>;
  setState: (s: GameState | null) => void;
  reboot: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children, backendOverride }: { children: ReactNode; backendOverride?: GameBackend }) {
  const toast = useToast();
  const guardian = useMemo<GuardianService>(() => new LocalGuardian(), []);
  const [status, setStatus] = useState<Status>('booting');
  const [bootError, setBootError] = useState<string | null>(null);
  const [backend, setBackend] = useState<GameBackend | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [bootKey, setBootKey] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      setStatus('booting');
      setBootError(null);
      try {
        const b: GameBackend = backendOverride ?? new LocalBackend();
        const loaded = await b.load();
        if (cancelled) return;
        setBackend(b);
        setState(loaded);
        setStatus(loaded ? 'ready' : 'needs-club');
      } catch (e) {
        if (cancelled) return;
        setBootError(e instanceof Error ? e.message : String(e));
        setStatus('error');
      }
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, [backendOverride, bootKey]);

  const run = useCallback<GameContextValue['run']>(
    async (action, opts) => {
      if (!backend) return undefined;
      if (busyRef.current) return undefined; // evita clique duplo
      busyRef.current = true;
      setBusy(true);
      try {
        const r = await action(backend);
        const next = opts?.pick ? opts.pick(r) : (r as unknown as GameState);
        if (next && typeof next === 'object' && 'schemaVersion' in next) {
          setState(next);
          setStatus('ready');
        }
        if (opts?.success) toast.show({ kind: 'success', text: opts.success });
        return r;
      } catch (e) {
        toast.show({ kind: 'error', text: isGameError(e) || e instanceof Error ? e.message : 'Algo deu errado.' });
        return undefined;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [backend, toast],
  );

  const value: GameContextValue = {
    status,
    bootError,
    backend,
    guardian,
    catalog: backend?.catalog ?? null,
    state,
    ledgerOk: backend instanceof LocalBackend ? backend.ledgerOk : true,
    busy,
    run,
    setState: (s) => {
      setState(s);
      setStatus(s ? 'ready' : 'needs-club');
    },
    reboot: () => setBootKey((k) => k + 1),
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame fora do GameProvider');
  return ctx;
}

/** Atalho para telas que só existem com clube criado. */
export function useReadyGame() {
  const g = useGame();
  if (!g.state || !g.catalog || !g.backend) throw new Error('Jogo não carregado');
  return { ...g, state: g.state, catalog: g.catalog, backend: g.backend };
}
