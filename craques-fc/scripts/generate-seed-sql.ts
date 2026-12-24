/**
 * Gera supabase/seed.sql a partir do MESMO código de domínio usado no app
 * (catálogo demo, formações, missões, conquistas, coleções, adversários, quiz).
 *
 *   npm run seed:sql
 *
 * O seed é idempotente (upsert) e pode ser reaplicado após mudanças no catálogo.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { demoCatalog } from '../src/domain/catalog/index.ts';
import { DEMO_CLUBS, STARTER_PLAYER_IDS } from '../src/domain/catalog/demo-catalog.ts';
import { FORMATIONS, autoLineup } from '../src/domain/squad.ts';
import { ACHIEVEMENTS, DAILY_MISSIONS, buildCollections } from '../src/domain/progression.ts';
import { listOpponents, opponentSnapshot } from '../src/domain/opponents.ts';
import { QUIZ_QUESTIONS } from '../src/domain/quiz/bank.ts';
import type { OwnedCard } from '../src/domain/types.ts';

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return `'${String(v).replace(/'/g, "''")}'`;
};
const j = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`;
const arr = (v: string[]) => `array[${v.map(q).join(', ')}]::text[]`;

export function shortNameOf(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !['DO', 'DA', 'DE', 'DEL', 'EC', 'FC', 'SC', 'AC', 'CF', 'SV', 'THE'].includes(w));
  const initials = words.map((w) => w[0]).join('');
  const s = initials.length >= 3 ? initials : (words[0] ?? 'CLUBE').slice(0, 3);
  return s.slice(0, 4);
}

export function buildSeedSql(): string {
  const catalog = demoCatalog();
  const out: string[] = [];
  out.push('-- GERADO por scripts/generate-seed-sql.ts — não edite à mão (rode: npm run seed:sql)');
  out.push('-- Dados de DEMONSTRAÇÃO: jogadores e clubes fictícios, sem relação com pessoas ou marcas reais.');
  out.push('begin;');

  out.push('\n-- Formações');
  for (const f of FORMATIONS) {
    out.push(
      `insert into public.formations (id, name, slots, style) values (${q(f.id)}, ${q(f.name)}, ${j(f.slots)}, ${j(f.style)}) ` +
        `on conflict (id) do update set name = excluded.name, slots = excluded.slots, style = excluded.style, active = true;`,
    );
  }

  out.push('\n-- Jogadores (catálogo demo)');
  for (const p of catalog.players) {
    const a = p.attributes;
    out.push(
      `insert into public.players (id, name, nationality, club, league, region, position, age, overall, potential, velocidade, finalizacao, passe, drible, defesa, fisico, rarity, market_value, category, source, look) values (` +
        [p.id, p.name, p.nationality, p.club, p.league, p.region, p.position, p.age, p.overall, p.potential, a.velocidade, a.finalizacao, a.passe, a.drible, a.defesa, a.fisico, p.rarity, p.marketValue, p.category, p.source]
          .map(q)
          .join(', ') +
        `, ${j(p.look)}) on conflict (id) do update set name = excluded.name, nationality = excluded.nationality, club = excluded.club, league = excluded.league, region = excluded.region, position = excluded.position, age = excluded.age, overall = excluded.overall, potential = excluded.potential, velocidade = excluded.velocidade, finalizacao = excluded.finalizacao, passe = excluded.passe, drible = excluded.drible, defesa = excluded.defesa, fisico = excluded.fisico, rarity = excluded.rarity, market_value = excluded.market_value, category = excluded.category, source = excluded.source, look = excluded.look, updated_at = now();`,
    );
  }

  out.push('\n-- Missões diárias');
  DAILY_MISSIONS.forEach((m, i) => {
    out.push(
      `insert into public.missions (id, title, metric, target, reward_coins, reward_pack, icon, sort) values (${q(m.id)}, ${q(m.title)}, ${q(m.metric)}, ${m.target}, ${m.reward.coins ?? 0}, ${q(m.reward.pack ?? null)}, ${q(m.icon)}, ${i}) ` +
        `on conflict (id) do update set title = excluded.title, metric = excluded.metric, target = excluded.target, reward_coins = excluded.reward_coins, reward_pack = excluded.reward_pack, icon = excluded.icon, sort = excluded.sort, active = true;`,
    );
  });

  out.push('\n-- Conquistas');
  for (const a of ACHIEVEMENTS) {
    out.push(
      `insert into public.achievements (id, title, description, icon, reward_coins, reward_pack) values (${q(a.id)}, ${q(a.title)}, ${q(a.description)}, ${q(a.icon)}, ${a.reward.coins ?? 0}, ${q(a.reward.pack ?? null)}) ` +
        `on conflict (id) do update set title = excluded.title, description = excluded.description, icon = excluded.icon, reward_coins = excluded.reward_coins, reward_pack = excluded.reward_pack;`,
    );
  }

  out.push('\n-- Coleções do álbum');
  for (const c of buildCollections(catalog)) {
    out.push(
      `insert into public.collections (id, title, player_ids, reward_coins, reward_pack) values (${q(c.id)}, ${q(c.title)}, ${arr(c.playerIds)}, ${c.reward.coins ?? 0}, ${q(c.reward.pack ?? null)}) ` +
        `on conflict (id) do update set title = excluded.title, player_ids = excluded.player_ids, reward_coins = excluded.reward_coins, reward_pack = excluded.reward_pack;`,
    );
  }

  out.push('\n-- Clubes adversários (IA) com o snapshot usado pelo motor de partidas');
  for (const o of listOpponents(catalog)) {
    const snap = opponentSnapshot(o, catalog);
    out.push(
      `insert into public.clubs (is_ai, ai_key, name, short_name, primary_color, secondary_color, formation_id, ai_difficulty, ai_overall, ai_kit, ai_strategy, ai_snapshot) values (true, ${q(o.id)}, ${q(o.name)}, ${q(shortNameOf(o.name))}, ${q(o.kit[0])}, ${q(o.kit[1])}, ${q(o.formationId)}, ${q(o.difficulty)}, ${o.overall}, ${arr(o.kit)}, ${q(o.strategy)}, ${j(snap)}) ` +
        `on conflict (ai_key) do update set name = excluded.name, short_name = excluded.short_name, primary_color = excluded.primary_color, secondary_color = excluded.secondary_color, formation_id = excluded.formation_id, ai_difficulty = excluded.ai_difficulty, ai_overall = excluded.ai_overall, ai_kit = excluded.ai_kit, ai_strategy = excluded.ai_strategy, ai_snapshot = excluded.ai_snapshot;`,
    );
  }
  if (DEMO_CLUBS.length !== listOpponents(catalog).length) throw new Error('adversários inconsistentes');

  out.push('\n-- Escalação inicial da academia (mesma que o app calcula no modo local)');
  const cards: OwnedCard[] = STARTER_PLAYER_IDS.map((playerId) => ({ id: playerId, playerId, origin: 'inicial', acquiredAt: '', level: 1, xp: 0, pricePaid: 0 }));
  const lu = autoLineup('4-3-3', cards, catalog);
  const starter = { formationId: lu.formationId, starters: lu.starters, bench: lu.bench, captain: lu.captainId, penalty: lu.penaltyTakerId, freeKick: lu.freeKickTakerId, corner: lu.cornerTakerId };
  out.push(`insert into public.game_config (key, value) values ('starter_lineup', ${j(starter)}) on conflict (key) do update set value = excluded.value;`);

  out.push('\n-- Competições (modos FICTÍCIOS na versão 1)');
  const comps: [string, string, string][] = [
    ['liga-nacional', 'Liga Nacional Craques (fictícia)', 'nacional'],
    ['copa-nacional', 'Copa Nacional Craques (fictícia)', 'copa'],
    ['taca-continental-sul', 'Taça Continental Sul (fictícia)', 'continental'],
    ['liga-campeoes', 'Liga dos Campeões Craques (fictícia)', 'continental'],
    ['copa-mundial', 'Copa Mundial de Clubes Craques (fictícia)', 'mundial'],
    ['torneio-ferias', 'Torneio de Férias (especial)', 'especial'],
  ];
  for (const [id, name, type] of comps) {
    out.push(`insert into public.competitions (id, name, type) values (${q(id)}, ${q(name)}, ${q(type)}) on conflict (id) do update set name = excluded.name, type = excluded.type;`);
  }

  out.push('\n-- Quiz Escolar (gabarito fica SOMENTE no servidor; a tabela não é legível pelo app)');
  for (const qq of QUIZ_QUESTIONS) {
    out.push(
      `insert into public.quiz_questions (id, subject, level, topic, prompt, options, answer, explanation) values (${q(qq.id)}, ${q(qq.subject)}, ${q(qq.level)}, ${q(qq.topic)}, ${q(qq.prompt)}, ${j(qq.options)}, ${qq.answer}, ${q(qq.explanation)}) ` +
        `on conflict (id) do update set subject = excluded.subject, level = excluded.level, topic = excluded.topic, prompt = excluded.prompt, options = excluded.options, answer = excluded.answer, explanation = excluded.explanation, active = true;`,
    );
  }

  out.push('\ncommit;\n');
  return out.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const target = new URL('../supabase/seed.sql', import.meta.url);
  writeFileSync(target, buildSeedSql());
  console.log(`seed gerado: ${fileURLToPath(target)}`);
}
