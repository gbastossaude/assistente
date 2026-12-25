import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import { useGame } from '@/store/game-store.tsx';
import { useToast } from '@/components/ui/Toast.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { PinPad } from '@/components/PinPad.tsx';
import { minutesLeft, PIN_REGEX, type GuardianSettings } from '@/services/guardian.ts';
import { CONSENT_VERSION } from '@/services/config.ts';

const LIMITS = [0, 30, 45, 60, 90, 120, 180];

/** Área dos pais — protegida por PIN. */
export default function Guardian() {
  const { guardian, backend, setState } = useGame();
  const toast = useToast();
  const [unlocked, setUnlocked] = useState(false);
  // PIN digitado na entrada fica só na memória desta tela (é exigido de novo pelo servidor para mudar limites)
  const [sessionPin, setSessionPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GuardianSettings | null>(null);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [working, setWorking] = useState(false);

  const reload = () => guardian.get().then(setSettings);
  useEffect(() => {
    void reload();
  }, [guardian]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!unlocked) {
    return (
      <div className="flex flex-col items-center gap-4 pt-6 text-center">
        <span className="text-6xl">🛡️</span>
        <PageHeader title="Responsável" subtitle="Área protegida. Peça para um adulto digitar o PIN." />
        {settings && !settings.hasPin ? (
          <Panel className="max-w-sm">
            <p className="mb-3 text-sm text-graphite-300">Nenhum PIN foi criado neste aparelho. Crie um agora (4 a 6 números):</p>
            <PinPad
              label="Novo PIN"
              onSubmit={async (pin) => {
                await guardian.setup({ pin, consentVersion: CONSENT_VERSION, dailyLimitMinutes: settings.dailyLimitMinutes });
                await reload();
                setSessionPin(pin);
                setUnlocked(true);
              }}
            />
          </Panel>
        ) : (
          <Panel>
            <PinPad
              error={pinError}
              onSubmit={async (pin) => {
                try {
                  const ok = await guardian.verifyPin(pin);
                  if (ok) {
                    setSessionPin(pin);
                    setUnlocked(true);
                    setPinError(null);
                  } else setPinError('PIN incorreto.');
                } catch (e) {
                  setPinError(e instanceof Error ? e.message : 'Erro ao verificar o PIN.');
                }
              }}
            />
          </Panel>
        )}
      </div>
    );
  }

  const left = settings ? minutesLeft(settings) : Infinity;

  async function exportData() {
    if (!backend) return;
    const data = await backend.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `craques-fc-dados-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.show({ kind: 'success', text: 'Arquivo de dados baixado.' });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Responsável" subtitle="Controles de segurança e privacidade" right={<Button size="sm" variant="ghost" onClick={() => { setUnlocked(false); setSessionPin(''); }}>Bloquear</Button>} />

      <Panel>
        <SectionTitle>⏱️ Tempo de jogo</SectionTitle>
        {settings && (
          <>
            <p className="text-sm text-graphite-300">
              Hoje: <b className="text-white">{Math.floor(settings.usedTodaySeconds / 60)} min</b> jogados
              {settings.dailyLimitMinutes > 0 && (
                <>
                  {' '}
                  · restam <b className="text-white">{Math.max(0, Math.floor(left))} min</b>
                  {settings.extraTodayMinutes > 0 && ` (inclui +${settings.extraTodayMinutes} min liberados hoje)`}
                </>
              )}
            </p>
            <p className="mb-1 mt-3 text-sm font-semibold">Limite diário</p>
            <div className="flex flex-wrap gap-2">
              {LIMITS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={async () => {
                    if (!(await guardian.setDailyLimit(sessionPin, l))) {
                      setUnlocked(false);
                      toast.show({ kind: 'error', text: 'PIN alterado ou incorreto. Digite o PIN de novo.' });
                      return;
                    }
                    await reload();
                    toast.show({ kind: 'success', text: l ? `Limite de ${l} minutos por dia.` : 'Sem limite diário.' });
                  }}
                  className={`rounded-full px-3 py-1.5 text-sm font-bold ${settings.dailyLimitMinutes === l ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}
                >
                  {l === 0 ? 'Sem limite' : `${l} min`}
                </button>
              ))}
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.quizAlwaysOpen}
              onClick={async () => {
                const open = !settings.quizAlwaysOpen;
                if (!(await guardian.setQuizAlwaysOpen(sessionPin, open))) {
                  setUnlocked(false);
                  toast.show({ kind: 'error', text: 'PIN alterado ou incorreto. Digite o PIN de novo.' });
                  return;
                }
                await reload();
                toast.show({ kind: 'success', text: open ? 'Quiz sempre liberado.' : 'O quiz agora conta no tempo de jogo.' });
              }}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-white/5 p-3 text-left"
            >
              <span className="flex-1">
                <span className="block text-sm font-semibold">🧠 Quiz sempre liberado</span>
                <span className="block text-xs text-graphite-300">Não gasta o tempo de jogo e continua aberto quando ele acaba.</span>
              </span>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${settings.quizAlwaysOpen ? 'bg-pitch-400 text-navy-950' : 'bg-white/10'}`}>{settings.quizAlwaysOpen ? 'Ligado' : 'Desligado'}</span>
            </button>
            {settings.dailyLimitMinutes > 0 && (
              <Button
                size="sm"
                variant="navy"
                className="mt-3"
                onClick={async () => {
                  if (!(await guardian.extendToday(sessionPin, 15))) {
                    setUnlocked(false);
                    toast.show({ kind: 'error', text: 'PIN alterado ou incorreto. Digite o PIN de novo.' });
                    return;
                  }
                  await reload();
                  toast.show({ kind: 'success', text: '+15 minutos liberados hoje.' });
                }}
              >
                Liberar +15 min hoje
              </Button>
            )}
          </>
        )}
      </Panel>

      <Panel>
        <SectionTitle>🔑 Trocar PIN</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <input aria-label="PIN atual" inputMode="numeric" type="password" maxLength={6} placeholder="PIN atual" value={oldPin} onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ''))} className="rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
          <input aria-label="Novo PIN" inputMode="numeric" type="password" maxLength={6} placeholder="Novo PIN" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} className="rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
        </div>
        <Button
          size="sm"
          className="mt-2"
          disabled={!PIN_REGEX.test(newPin) || oldPin.length < 4}
          onClick={async () => {
            try {
              const ok = await guardian.changePin(oldPin, newPin);
              toast.show(ok ? { kind: 'success', text: 'PIN alterado.' } : { kind: 'error', text: 'PIN atual incorreto.' });
              if (ok) {
                setSessionPin(newPin);
                setOldPin('');
                setNewPin('');
              }
            } catch (e) {
              toast.show({ kind: 'error', text: e instanceof Error ? e.message : 'Erro.' });
            }
          }}
        >
          Salvar novo PIN
        </Button>
      </Panel>

      <Panel>
        <SectionTitle>🛡️ Segurança infantil</SectionTitle>
        <ul className="space-y-1 text-sm text-graphite-300">
          <li>✅ Sem chat e sem contato com outros jogadores</li>
          <li>✅ Sem anúncios e sem rastreadores de terceiros</li>
          <li>✅ Sem compras com dinheiro real e sem apostas</li>
          <li>✅ Pacotes ganhos jogando ou comprados só com moedas do jogo, com chances sempre visíveis</li>
          <li>✅ Só um apelido é pedido para a criança</li>
          <li>
            ✅ Consentimento do responsável registrado em {settings?.consentAt ? new Date(settings.consentAt).toLocaleString('pt-BR') : '—'} (termo {settings?.consentVersion ?? CONSENT_VERSION})
          </li>
        </ul>
      </Panel>

      <Panel>
        <SectionTitle>📄 Dados pessoais (LGPD)</SectionTitle>
        <p className="mb-3 text-sm text-graphite-300">
          Todos os dados ficam apenas neste aparelho (armazenamento local do navegador). Nada é enviado para a internet.
        </p>
        <Button variant="navy" size="sm" onClick={exportData}>
          Baixar meus dados
        </Button>
        <p className="mt-2 text-xs text-graphite-300">
          Para levar o clube para outro celular, use <Link to="/celular" className="font-bold text-gold-400 underline">Salvar progresso</Link>.
        </p>
        <div className="mt-4 rounded-2xl border border-red-500/40 bg-red-500/10 p-3">
          <p className="text-sm font-bold text-red-300">Apagar tudo</p>
          <p className="mb-2 text-xs text-graphite-300">Remove clube, cartas, moedas, histórico e configurações. Não dá para desfazer. Digite APAGAR para confirmar.</p>
          <input aria-label="Confirmação" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} className="mb-2 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
          <Button
            variant="danger"
            size="sm"
            disabled={confirmText !== 'APAGAR' || working}
            onClick={async () => {
              if (!backend) return;
              setWorking(true);
              try {
                await backend.deleteAllData();
                toast.show({ kind: 'success', text: 'Todos os dados foram apagados.' });
                setState(null);
              } catch (e) {
                toast.show({ kind: 'error', text: e instanceof Error ? e.message : 'Erro ao apagar.' });
              } finally {
                setWorking(false);
              }
            }}
          >
            Apagar todos os dados
          </Button>
        </div>
      </Panel>
    </div>
  );
}
