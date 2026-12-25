import { useRef, useState } from 'react';
import { useGame } from '@/store/game-store.tsx';
import { useToast } from '@/components/ui/Toast.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { PinPad } from '@/components/PinPad.tsx';
import { BACKUP_MAX_BYTES, parseBackup, type ParsedBackup } from '@/services/backup.ts';

/**
 * Escolhe um arquivo de progresso, mostra o que tem nele e restaura.
 * `needsPin`: quando já existe um clube neste aparelho, só o responsável pode substituir.
 */
export function RestoreBackup({ needsPin, onRestored }: { needsPin: boolean; onRestored?: () => void }) {
  const { run, guardian, busy } = useGame();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ text: string; info: ParsedBackup } | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  async function pickFile(f: File | undefined) {
    if (!f) return;
    setPinError(null);
    try {
      if (f.size > BACKUP_MAX_BYTES) throw new Error('Este arquivo é grande demais para ser um progresso do jogo.');
      const text = await f.text();
      setFile({ text, info: parseBackup(text) });
    } catch (e) {
      setFile(null);
      toast.show({ kind: 'error', text: e instanceof Error ? e.message : 'Não foi possível ler o arquivo.' });
    }
  }

  async function restore() {
    if (!file) return;
    const r = await run((b) => b.restoreBackup(file.text), { success: 'Progresso restaurado!' });
    if (r) {
      setFile(null);
      onRestored?.();
    }
  }

  const s = file?.info.state;
  return (
    <div className="space-y-3">
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="hidden"
        aria-label="Arquivo de progresso"
        onChange={(e) => {
          void pickFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <Button variant="navy" className="w-full" onClick={() => input.current?.click()}>
        📂 Escolher arquivo salvo
      </Button>
      {s && (
        <div className="space-y-3 rounded-2xl border border-gold-500/40 bg-black/25 p-3" data-testid="backup-info">
          <div className="text-sm">
            <p className="font-display text-xl font-extrabold uppercase">{s.club.name}</p>
            <p className="text-graphite-300">
              Técnico {s.profile.nickname} · nível {s.club.level} · {s.cards.length} jogadores · {s.wallet.balance.toLocaleString('pt-BR')} moedas
            </p>
            {file.info.savedAt && <p className="text-xs text-graphite-300">Salvo em {new Date(file.info.savedAt).toLocaleString('pt-BR')}</p>}
          </div>
          {needsPin ? (
            <>
              <p className="rounded-xl bg-red-500/15 p-2 text-sm text-red-200">⚠️ O progresso deste aparelho será trocado pelo do arquivo. Para confirmar, o responsável digita o PIN.</p>
              <PinPad
                busy={busy}
                error={pinError}
                onSubmit={async (pin) => {
                  try {
                    if (await guardian.verifyPin(pin)) await restore();
                    else setPinError('PIN incorreto.');
                  } catch (e) {
                    setPinError(e instanceof Error ? e.message : 'Erro ao verificar o PIN.');
                  }
                }}
              />
            </>
          ) : (
            <Button variant="green" className="w-full" disabled={busy} onClick={restore}>
              Continuar com este clube
            </Button>
          )}
          <Button variant="ghost" size="sm" className="w-full" onClick={() => setFile(null)}>
            Cancelar
          </Button>
        </div>
      )}
    </div>
  );
}
