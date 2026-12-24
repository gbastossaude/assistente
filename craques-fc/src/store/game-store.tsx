/**
 * Estado global do jogo na interface.
 * A interface nunca altera o GameState sozinha: chama o backend e exibe o estado devolvido.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Catalog } from '@/domain/catalog/index.ts';
import { isGameError } from '@/domain/errors.ts';
import type { GameState } from '@/domain/types.ts';
import type { GameBackend } from '@/services/backend.ts';
import { LocalBackend } from '@/services/local-backend.ts';
import { CloudGuardian, LocalGuardian, type GuardianService } from '@/services/guardian.ts';
import { isCloudConfigured } from '@/services/config.ts';
import { useToast } from '@/components/ui/Toast.tsx';

type Status = 'booting' | 'needs-auth' | 'needs-club' | 'ready' | 'error';

interface GameContextValue {
  status: Status;
  bootError: string | null;
  mode: 'local' | 'cloud';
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
  signOut: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children, backendOverride }: { children: ReactNode; backendOverride?: GameBackend }) {
  const toast = useToast();
  const mode: 'local' | 'cloud' = backendOverride ? backendOverride.kind : isCloudConfigured ? 'cloud' : 'local';
  // supabase-js só é carregado no modo online (bundle menor no modo demonstração)
  const [sb, setSb] = useState<SupabaseClient | null>(null);
  const guardian = useMemo<GuardianService>(() => (sb && mode === 'cloud' ? new CloudGuardian(sb) : new LocalGuardian()), [sb, mode]);
  const [status, setStatus] = useState<Status>('booting');
  const [bootError, setBootError] = useState<string | null>(null);
  const [backend, setBackend] = useState<GameBackend | null>(null);
  const [state, setState] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [bootKey, setBootKey] = useState(0);
  const [sessionUser, setSessionUser] = useState<string | null>(null);
  const busyRef = useRef(false);

  // modo online: carrega o cliente Supabase e acompanha a sessão do responsável
  useEffect(() => {
    if (mode !== 'cloud' || backendOverride) return;
    let unsub: (() => void) | undefined;
    void import('@/services/supabase-client.ts').then(({ getSupabase }) => {
      const client = getSupabase();
      if (!client) return;
      setSb(client);
      const { data } = client.auth.onAuthStateChange((_e, s) => setSessionUser(s?.user.id ?? null));
      unsub = () => data.subscription.unsubscribe();
    });
    return () => unsub?.();
  }, [mode, backendOverride]);

  useEffect(() => {
    let cancelled = false;
    async function boot() {
      setStatus('booting');
      setBootError(null);
      try {
        let b: GameBackend;
        if (backendOverride) b = backendOverride;
        else if (mode === 'cloud') {
          if (!sb) return; // aguardando o cliente carregar
          const { data } = await sb.auth.getSession();
          if (!data.session) {
            if (!cancelled) setStatus('needs-auth');
            return;
          }
          const { SupabaseBackend } = await import('@/services/supabase-backend.ts');
          b = await SupabaseBackend.create(sb);
        } else b = new LocalBackend();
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
  }, [backendOverride, mode, sb, bootKey, sessionUser]);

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
    mode,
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
    signOut: async () => {
      if (sb) await sb.auth.signOut();
      setState(null);
      setBootKey((k) => k + 1);
    },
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
