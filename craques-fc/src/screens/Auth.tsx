import { useState, type FormEvent } from 'react';
import { getSupabase } from '@/services/supabase-client.ts';
import { CONSENT_VERSION } from '@/services/config.ts';
import { Button } from '@/components/ui/Button.tsx';
import { useGame } from '@/store/game-store.tsx';

/** Entrada/cadastro da conta do RESPONSÁVEL (modo online). A criança não tem login próprio. */
export function AuthScreen() {
  const { reboot } = useGame();
  const [tab, setTab] = useState<'entrar' | 'cadastrar'>('entrar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [adult, setAdult] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validPassword = password.length >= 8;
  const canSubmit = tab === 'entrar' ? validEmail && password.length > 0 : validEmail && validPassword && password === password2 && adult;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !canSubmit) return;
    setBusy(true);
    setMessage(null);
    try {
      if (tab === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        reboot();
      } else {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { app: 'craques-fc', role: 'guardian', consent_version: CONSENT_VERSION, guardian_declared_adult: true }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) reboot();
        else setMessage({ kind: 'ok', text: 'Conta criada! Confirme o e-mail que enviamos e depois entre.' });
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Erro ao entrar.';
      setMessage({ kind: 'err', text: text.includes('Invalid login') ? 'E-mail ou senha incorretos.' : text });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stadium-bg flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <img src="/favicon.svg" alt="" width={90} height={90} />
      <h1 className="mt-2 font-display text-5xl font-extrabold uppercase text-gold-gradient">Craques FC</h1>
      <p className="mb-5 text-sm text-graphite-300">Acesso do responsável</p>
      <form onSubmit={submit} className="panel w-full max-w-sm space-y-3 rounded-3xl p-5">
        <div className="grid grid-cols-2 rounded-xl bg-black/30 p-1">
          {(['entrar', 'cadastrar'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-lg py-2 font-display font-bold uppercase ${tab === t ? 'bg-gold-500 text-navy-950' : ''}`}>
              {t === 'entrar' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>
        <label className="block text-sm font-semibold">
          E-mail do responsável
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
        </label>
        <label className="block text-sm font-semibold">
          Senha {tab === 'cadastrar' && <span className="font-normal text-graphite-500">(mínimo 8 caracteres)</span>}
          <input type="password" autoComplete={tab === 'entrar' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
        </label>
        {tab === 'cadastrar' && (
          <>
            <label className="block text-sm font-semibold">
              Repita a senha
              <input type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
            </label>
            <label className="flex items-start gap-2 text-xs text-graphite-300">
              <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#d4af37]" />
              Declaro ser maior de 18 anos e responsável legal pela criança que vai jogar.
            </label>
          </>
        )}
        {message && (
          <p role="alert" className={`text-sm ${message.kind === 'ok' ? 'text-pitch-400' : 'text-red-400'}`}>
            {message.text}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!canSubmit || busy}>
          {busy ? 'Aguarde…' : tab === 'entrar' ? 'Entrar' : 'Criar conta'}
        </Button>
      </form>
    </div>
  );
}
