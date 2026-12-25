import { Link } from 'react-router';
import { PageHeader } from '@/components/ui/Panel.tsx';

const LINKS = [
  ['/clube', '🏠', 'Meu clube'],
  ['/elenco', '👕', 'Meu elenco'],
  ['/escalacao', '📋', 'Escalação'],
  ['/album', '📒', 'Álbum'],
  ['/mercado', '🔁', 'Mercado'],
  ['/carteira', '💰', 'Carteira'],
  ['/partidas', '⚽', 'Partidas'],
  ['/quiz', '🧠', 'Quiz Escolar'],
  ['/penaltis', '🥅', 'Pênaltis'],
  ['/missoes', '✅', 'Missões e conquistas'],
  ['/historico', '📜', 'Histórico'],
  ['/responsavel', '🛡️', 'Área do responsável'],
] as const;

const SOON = [
  ['🏆', 'Campeonatos', 'Nacional, copas, continentais e mundial (fictícios)'],
  ['🏋️', 'Centro de treinamento', 'Treinos e evolução de atributos'],
  ['🌱', 'Academia de jovens', 'Revele novos talentos'],
  ['🏟️', 'Melhorias no estádio', 'Mais capacidade e bônus'],
] as const;

export default function More() {
  return (
    <div className="space-y-5">
      <PageHeader title="Menu" />
      <div className="grid grid-cols-2 gap-3">
        {LINKS.map(([to, icon, label]) => (
          <Link key={to} to={to} className="panel flex items-center gap-3 rounded-2xl p-3">
            <span className="text-3xl">{icon}</span>
            <span className="font-display text-lg font-bold uppercase leading-tight">{label}</span>
          </Link>
        ))}
      </div>
      <div>
        <p className="mb-2 font-display text-lg font-extrabold uppercase text-gold-400">Em construção (próximas fases)</p>
        <ul className="space-y-2" aria-label="Funcionalidades em desenvolvimento">
          {SOON.map(([icon, title, text]) => (
            <li key={title} className="flex items-center gap-3 rounded-2xl border border-dashed border-white/15 p-3 opacity-70">
              <span className="text-3xl grayscale">{icon}</span>
              <div>
                <p className="font-bold">{title}</p>
                <p className="text-xs text-graphite-300">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-center text-[11px] text-graphite-500">CRAQUES FC v0.1 · Fase 1 · Sem anúncios, sem chat, sem compras com dinheiro real.</p>
    </div>
  );
}
