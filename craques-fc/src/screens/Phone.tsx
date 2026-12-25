import { useState } from 'react';
import { useReadyGame } from '@/store/game-store.tsx';
import { useToast } from '@/components/ui/Toast.tsx';
import { PageHeader, Panel, SectionTitle } from '@/components/ui/Panel.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { RestoreBackup } from '@/components/RestoreBackup.tsx';
import { backupFileName } from '@/services/backup.ts';
import { keepStorage, promptInstall, saveFile, useInstall } from '@/services/install.ts';

function InstallSteps({ platform }: { platform: 'ios' | 'android' | 'outro' }) {
  const steps =
    platform === 'ios'
      ? ['Abra este site no Safari.', 'Toque no botão Compartilhar (quadrado com uma seta para cima).', 'Escolha “Adicionar à Tela de Início” e toque em “Adicionar”.']
      : platform === 'android'
        ? ['Abra este site no Chrome.', 'Toque no menu ⋮, no canto de cima.', 'Escolha “Instalar app” ou “Adicionar à tela inicial”.']
        : ['Abra craques-fc.netlify.app no celular.', 'No Android (Chrome): menu ⋮ → “Instalar app”.', 'No iPhone (Safari): Compartilhar → “Adicionar à Tela de Início”.'];
  return (
    <ol className="space-y-2 text-sm">
      {steps.map((t, i) => (
        <li key={t} className="flex gap-3">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-500 font-display font-extrabold text-navy-950">{i + 1}</span>
          {t}
        </li>
      ))}
    </ol>
  );
}

/** Baixar o app no celular e salvar/restaurar o progresso em arquivo. */
export default function Phone() {
  const { state, backend } = useReadyGame();
  const toast = useToast();
  const install = useInstall();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      void keepStorage();
      const now = new Date();
      const r = await saveFile(backupFileName(state, now), JSON.stringify(await backend.createBackup()));
      if (r === 'salvo') toast.show({ kind: 'success', text: 'Arquivo de progresso criado! Guarde em um lugar seguro.' });
    } catch (e) {
      toast.show({ kind: 'error', text: e instanceof Error ? e.message : 'Não foi possível salvar o arquivo.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="No celular" subtitle="Baixe o jogo e guarde seu progresso" />
      <Panel>
        <SectionTitle>📲 Baixar o jogo</SectionTitle>
        {install.standalone || install.justInstalled ? (
          <p className="rounded-2xl bg-pitch-500/20 p-3 text-sm font-bold text-pitch-300">✅ O CRAQUES FC já está instalado neste aparelho. Ele abre até sem internet!</p>
        ) : install.canPrompt ? (
          <>
            <p className="mb-3 text-sm text-graphite-200">O jogo fica com ícone na tela, abre em tela cheia e funciona sem internet.</p>
            <Button size="lg" variant="green" className="w-full" onClick={() => void promptInstall()}>
              Instalar agora
            </Button>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-graphite-200">O jogo fica com ícone na tela, abre em tela cheia e funciona sem internet.</p>
            <InstallSteps platform={install.platform} />
          </>
        )}
        {install.platform === 'ios' && !install.standalone && (
          <p className="mt-3 rounded-2xl bg-gold-500/15 p-3 text-xs text-gold-200">No iPhone, o app instalado começa com um progresso novo. Salve o progresso aqui embaixo antes e restaure dentro do app.</p>
        )}
      </Panel>

      <Panel>
        <SectionTitle>💾 Salvar progresso</SectionTitle>
        <p className="mb-3 text-sm text-graphite-200">
          O jogo já salva sozinho neste aparelho. Com o arquivo, você guarda uma cópia de <b>{state.club.name}</b> ou leva o clube para outro celular.
        </p>
        <Button variant="gold" className="w-full" disabled={saving} onClick={save} data-testid="backup-save">
          Salvar progresso no celular
        </Button>
        <p className="mt-2 text-[11px] text-graphite-400">O arquivo tem o apelido e os dados do jogo. O PIN do responsável não vai junto.</p>
      </Panel>

      <Panel>
        <SectionTitle>♻️ Restaurar progresso</SectionTitle>
        <p className="mb-3 text-sm text-graphite-200">Tem um arquivo salvo? Escolha-o para continuar daquele ponto.</p>
        <RestoreBackup needsPin />
      </Panel>
    </div>
  );
}
