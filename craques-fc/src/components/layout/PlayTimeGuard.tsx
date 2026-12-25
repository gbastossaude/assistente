import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useGame } from '@/store/game-store.tsx';
import { minutesLeft, type GuardianSettings } from '@/services/guardian.ts';
import { useToast } from '@/components/ui/Toast.tsx';
import { PinPad } from '@/components/PinPad.tsx';
import { Button } from '@/components/ui/Button.tsx';

const TICK_SECONDS = 20;

/**
 * Conta o tempo de uso (só com a tela visível) e bloqueia o jogo ao atingir o limite do responsável.
 * O quiz fica de fora (não gasta tempo nem é bloqueado), a não ser que o responsável mude isso.
 */
export function PlayTimeGuard({ children }: { children: ReactNode }) {
  const { guardian } = useGame();
  const toast = useToast();
  const [settings, setSettings] = useState<GuardianSettings | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const warned = useRef(false);
  const navigate = useNavigate();
  const onQuiz = useLocation().pathname.replace(/\/$/, '') === '/quiz';
  const quizOpen = settings?.quizAlwaysOpen ?? true;
  const freeNow = onQuiz && quizOpen;

  const refresh = useCallback(async (add: number) => {
    try {
      const s = add > 0 ? await guardian.addUsage(add) : await guardian.get();
      setSettings(s);
      const left = minutesLeft(s);
      if (left <= 5 && left > 0 && !warned.current) {
        warned.current = true;
        toast.show({ kind: 'info', text: `Faltam ${Math.ceil(left)} minutos de jogo hoje.` });
      }
    } catch {
      /* sem conexão: tenta no próximo ciclo */
    }
  }, [guardian, toast]);

  useEffect(() => {
    void refresh(0);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(freeNow ? 0 : TICK_SECONDS);
    }, TICK_SECONDS * 1000);
    return () => clearInterval(id);
  }, [refresh, freeNow]);

  const locked = !freeNow && (settings ? minutesLeft(settings) <= 0 : false);

  return (
    <>
      {children}
      {locked && (
        <div className="stadium-bg fixed inset-0 z-[90] flex flex-col items-center justify-center gap-4 p-6 text-center" role="dialog" aria-modal="true" aria-label="Tempo de jogo esgotado">
          <div className="text-6xl">🌙</div>
          <h1 className="font-display text-4xl font-extrabold uppercase text-gold-gradient">Hora do intervalo!</h1>
          <p className="max-w-xs text-graphite-300">Você jogou bastante hoje. Seu time está salvo e descansando. Volte amanhã para mais partidas!</p>
          {quizOpen && (
            <Button variant="green" onClick={() => navigate('/quiz')}>
              🧠 Jogar o Quiz
            </Button>
          )}
          <div className="panel mt-2 rounded-3xl p-4">
            <p className="mb-2 text-xs text-graphite-300">Responsável: digite o PIN para liberar mais 30 minutos.</p>
            <PinPad
              error={pinError}
              onSubmit={async (pin) => {
                try {
                  if (await guardian.extendToday(pin, 30)) {
                    setPinError(null);
                    warned.current = false;
                    await refresh(0);
                  } else setPinError('PIN incorreto.');
                } catch (e) {
                  setPinError(e instanceof Error ? e.message : 'Erro ao verificar o PIN.');
                }
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
