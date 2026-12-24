import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="stadium-bg flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
          <div className="text-6xl">🤕</div>
          <p className="font-display text-3xl font-extrabold uppercase">Ops! Lesão no sistema</p>
          <p className="text-sm text-graphite-300">Seu progresso está salvo. Toque abaixo para voltar ao jogo.</p>
          <button type="button" className="rounded-xl bg-gold-500 px-5 py-3 font-display font-bold uppercase text-navy-950" onClick={() => (window.location.href = '/')}>
            Voltar ao início
          </button>
        </div>
      );
    return this.props.children;
  }
}
