import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '@/store/game-store.tsx';
import { Button } from '@/components/ui/Button.tsx';
import { Crest } from '@/components/Crest.tsx';
import { PIN_REGEX } from '@/services/guardian.ts';
import { CONSENT_VERSION } from '@/services/config.ts';
import { RestoreBackup } from '@/components/RestoreBackup.tsx';
import type { ClubIdentity } from '@/domain/types.ts';

const PALETTES: [string, string][] = [
  ['#0a1530', '#d4af37'],
  ['#13854a', '#ffffff'],
  ['#b91c1c', '#ffffff'],
  ['#1d4ed8', '#facc15'],
  ['#111827', '#e5e7eb'],
  ['#7c3aed', '#fde68a'],
  ['#ea580c', '#0f172a'],
  ['#0891b2', '#f8fafc'],
];
const CRESTS: ClubIdentity['crest'][] = ['escudo', 'circulo', 'diamante'];
const SYMBOLS: { id: ClubIdentity['symbol']; label: string }[] = [
  { id: 'estrela', label: 'Estrela' },
  { id: 'raio', label: 'Raio' },
  { id: 'coroa', label: 'Coroa' },
  { id: 'bola', label: 'Bola' },
  { id: 'leao', label: 'Leão' },
  { id: 'aguia', label: 'Águia' },
];
const LIMITS = [0, 30, 60, 90, 120];

export function Onboarding() {
  const { guardian, run } = useGame();
  const [step, setStep] = useState(0);
  const [hasGuardian, setHasGuardian] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [limit, setLimit] = useState(60);
  const [nickname, setNickname] = useState('');
  const [identity, setIdentity] = useState<ClubIdentity>({ name: 'Craques FC', shortName: 'CFC', primary: '#0a1530', secondary: '#d4af37', crest: 'escudo', symbol: 'estrela' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    guardian.get().then((g) => setHasGuardian(g.hasPin)).catch(() => setHasGuardian(false));
  }, [guardian]);

  const guardianValid = consent && PIN_REGEX.test(pin) && pin === pin2;
  const clubValid = nickname.trim().length >= 2 && identity.name.trim().length >= 3 && identity.shortName.trim().length >= 2;

  async function saveGuardian() {
    setError(null);
    setSaving(true);
    try {
      await guardian.setup({ pin, consentVersion: CONSENT_VERSION, dailyLimitMinutes: limit });
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  }

  async function createClub() {
    setSaving(true);
    await run((b) => b.createClub({ nickname: nickname.trim(), identity: { ...identity, shortName: identity.shortName.trim().toUpperCase() } }), { success: 'Clube fundado! Bem-vindo ao CRAQUES FC!' });
    setSaving(false);
  }

  return (
    <div className="stadium-bg flex min-h-dvh flex-col items-center px-5 py-8">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col items-center gap-5 pt-10 text-center">
              <motion.img src="/favicon.svg" alt="" width={140} height={140} initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }} />
              <h1 className="font-display text-5xl font-extrabold uppercase leading-none text-gold-gradient">Craques FC</h1>
              <p className="text-lg text-white/90">Monte seu time, colecione figurinhas e transforme seu clube no maior do mundo!</p>
              <ul className="space-y-1 text-left text-sm text-graphite-300">
                <li>⚽ 18 jogadores da academia esperando por você</li>
                <li>📒 Álbum com mais de 1.200 figurinhas: Brasileirão, Libertadores, craques do mundo e lendas</li>
                <li>🏆 Partidas, missões e conquistas</li>
                <li>🛡️ Sem anúncios, sem chat e sem compras com dinheiro</li>
              </ul>
              <Button size="lg" onClick={() => setStep(hasGuardian ? 2 : 1)}>
                Começar
              </Button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="panel space-y-4 rounded-3xl p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Passo 1 de 2 · Para o responsável</p>
              <h2 className="font-display text-3xl font-extrabold uppercase">Olá, responsável!</h2>
              <p className="text-sm text-graphite-300">
                O CRAQUES FC foi feito para crianças. Antes de começar, crie um PIN para a <b>área do responsável</b>, onde você controla o tempo de jogo e os dados.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-semibold">
                  PIN (4 a 6 números)
                  <input inputMode="numeric" type="password" autoComplete="new-password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2 text-lg tracking-[0.4em]" />
                </label>
                <label className="text-sm font-semibold">
                  Repita o PIN
                  <input inputMode="numeric" type="password" autoComplete="new-password" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2 text-lg tracking-[0.4em]" />
                </label>
              </div>
              {pin2.length >= 4 && pin !== pin2 && <p className="text-sm text-red-400">Os PINs não são iguais.</p>}
              <div>
                <p className="mb-1 text-sm font-semibold">Limite de jogo por dia</p>
                <div className="flex flex-wrap gap-2">
                  {LIMITS.map((l) => (
                    <button key={l} type="button" onClick={() => setLimit(l)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${limit === l ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
                      {l === 0 ? 'Sem limite' : `${l} min`}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-start gap-3 rounded-2xl bg-black/30 p-3 text-sm">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 accent-[#d4af37]" />
                <span>
                  Sou o pai, a mãe ou o responsável legal e <b>autorizo</b> o uso do CRAQUES FC por esta criança, conforme o resumo de privacidade.{' '}
                  <button type="button" className="font-bold text-gold-400 underline" onClick={() => setShowPrivacy((v) => !v)}>
                    {showPrivacy ? 'Fechar resumo' : 'Ler resumo'}
                  </button>
                </span>
              </label>
              {showPrivacy && (
                <div className="space-y-1 rounded-2xl bg-black/30 p-3 text-xs text-graphite-300">
                  <p>• Pedimos apenas um <b>apelido</b> para a criança — nunca nome completo, foto, escola ou endereço.</p>
                  <p>• Não há chat, anúncios, rastreadores, contato com desconhecidos ou compras com dinheiro real.</p>
                  <p>• Tudo fica salvo apenas neste aparelho. Nada é enviado para a internet.</p>
                  <p>• Você pode exportar ou apagar todos os dados a qualquer momento na área do responsável.</p>
                  <p>• Termo versão {CONSENT_VERSION} (LGPD, art. 14 — tratamento de dados de crianças com consentimento do responsável).</p>
                </div>
              )}
              {error && <p className="text-sm text-red-400">{error}</p>}
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(0)}>
                  Voltar
                </Button>
                <Button disabled={!guardianValid || saving} onClick={saveGuardian}>
                  {saving ? 'Salvando…' : 'Continuar'}
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="panel space-y-4 rounded-3xl p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Passo 2 de 2 · Seu clube</p>
              <div className="flex items-center gap-4">
                <motion.div key={`${identity.primary}${identity.crest}${identity.symbol}`} initial={{ scale: 0.8, rotate: -8 }} animate={{ scale: 1, rotate: 0 }}>
                  <Crest identity={identity} size={96} />
                </motion.div>
                <div>
                  <h2 className="font-display text-3xl font-extrabold uppercase leading-none">Crie seu clube</h2>
                  <p className="text-sm text-graphite-300">Você é o dono! Escolha nome, cores e escudo.</p>
                </div>
              </div>
              <label className="block text-sm font-semibold">
                Seu apelido de técnico
                <input value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} placeholder="Ex.: Professor Gui" className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
                <span className="text-xs font-normal text-graphite-500">Use um apelido. Não coloque nome completo.</span>
              </label>
              <div className="grid grid-cols-[1fr_90px] gap-3">
                <label className="text-sm font-semibold">
                  Nome do clube
                  <input value={identity.name} maxLength={30} onChange={(e) => setIdentity({ ...identity, name: e.target.value })} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2" />
                </label>
                <label className="text-sm font-semibold">
                  Sigla
                  <input value={identity.shortName} maxLength={4} onChange={(e) => setIdentity({ ...identity, shortName: e.target.value.toUpperCase() })} className="mt-1 w-full rounded-xl border border-white/15 bg-navy-950 px-3 py-2 uppercase" />
                </label>
              </div>
              <div>
                <p className="mb-1 text-sm font-semibold">Cores</p>
                <div className="flex flex-wrap gap-2">
                  {PALETTES.map(([a, b]) => (
                    <button key={a + b} type="button" aria-label={`Cores ${a} e ${b}`} onClick={() => setIdentity({ ...identity, primary: a, secondary: b })} className={`h-10 w-10 overflow-hidden rounded-full border-2 ${identity.primary === a && identity.secondary === b ? 'border-gold-400 ring-2 ring-gold-400' : 'border-white/20'}`}>
                      <span className="block h-1/2" style={{ background: a }} />
                      <span className="block h-1/2" style={{ background: b }} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {CRESTS.map((c) => (
                  <button key={c} type="button" onClick={() => setIdentity({ ...identity, crest: c })} className={`rounded-full px-3 py-1.5 text-sm font-bold capitalize ${identity.crest === c ? 'bg-gold-500 text-navy-950' : 'bg-white/10'}`}>
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {SYMBOLS.map((s) => (
                  <button key={s.id} type="button" onClick={() => setIdentity({ ...identity, symbol: s.id })} className={`rounded-full px-3 py-1.5 text-sm font-bold ${identity.symbol === s.id ? 'bg-pitch-500' : 'bg-white/10'}`}>
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(hasGuardian ? 0 : 1)}>
                  Voltar
                </Button>
                <Button variant="green" disabled={!clubValid || saving} onClick={createClub}>
                  {saving ? 'Fundando…' : 'Fundar clube'}
                </Button>
              </div>
              <details className="rounded-2xl bg-black/25 p-3">
                <summary className="cursor-pointer text-sm font-bold text-gold-400">Já tenho um progresso salvo</summary>
                <p className="my-2 text-xs text-graphite-300">Escolha o arquivo salvo em outro aparelho para continuar com o mesmo clube.</p>
                <RestoreBackup needsPin={false} />
              </details>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
