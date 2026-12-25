/** Instalação do app no celular (PWA) e pedido para o navegador não apagar o progresso. */
import { useSyncExternalStore } from 'react';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type Platform = 'ios' | 'android' | 'outro';

export interface InstallState {
  /** aberto como app (já instalado) */
  standalone: boolean;
  /** o navegador deixa instalar com um toque */
  canPrompt: boolean;
  /** instalado agora, nesta visita */
  justInstalled: boolean;
  platform: Platform;
}

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(ua) ? 'android' : 'outro';
}

function detectStandalone(): boolean {
  return (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || (navigator as { standalone?: boolean }).standalone === true;
}

let deferred: InstallPromptEvent | null = null;
let current: InstallState = { standalone: detectStandalone(), canPrompt: false, justInstalled: false, platform: detectPlatform() };
const listeners = new Set<() => void>();

function set(patch: Partial<InstallState>) {
  current = { ...current, ...patch };
  listeners.forEach((l) => l());
}

/** Chamar cedo: o navegador avisa uma única vez, logo ao abrir, que dá para instalar. */
export function initInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    set({ canPrompt: true });
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    set({ canPrompt: false, justInstalled: true });
  });
  if (current.standalone) void keepStorage();
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null; // cada evento só pode ser usado uma vez
  set({ canPrompt: false });
  await e.prompt();
  const { outcome } = await e.userChoice;
  void keepStorage();
  return outcome === 'accepted';
}

/** Pede ao navegador para não apagar o progresso quando faltar espaço. */
export async function keepStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export function useInstall(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** Salva um arquivo: no iPhone abre "Salvar em Arquivos"; nos outros, vai para Downloads. */
export async function saveFile(name: string, content: string): Promise<'salvo' | 'cancelado'> {
  const file = new File([content], name, { type: 'application/json' });
  if (current.platform === 'ios' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'salvo';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'salvo';
}
