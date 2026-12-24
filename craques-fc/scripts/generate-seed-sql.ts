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
import type { TeamSnapshot } from '../src/domain/match/engine.ts';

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

/**
 * O snapshot do adversário repete dados de craques.players. Para o seed ficar pequeno,
 * ele é montado no banco a partir dos ids (o teste de banco confere que é idêntico ao do app).
 */
const SNAP_FN = `create or replace function pg_temp.snap(p_ids text[]) returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(jsonb_build_object('cardId', 'opp-' || p.id, 'name', p.name, 'position', p.position, 'overall', p.overall,
    'attributes', jsonb_build_object('velocidade', p.velocidade, 'finalizacao', p.finalizacao, 'passe', p.passe, 'drible', p.drible, 'defesa', p.defesa, 'fisico', p.fisico))
    order by u.ord), '[]'::jsonb)
  from unnest(p_ids) with ordinality u(id, ord) join craques.players p on p.id = u.id
$$;`;

function snapshotSql(s: TeamSnapshot): string {
  const ids = (list: { cardId: string }[]) => arr(list.map((x) => x.cardId.replace(/^opp-/, '')));
  const extra = Object.keys(s).filter((k) => !['name', 'formationId', 'strategy', 'chemistry', 'starters', 'bench'].includes(k));
  if (extra.length) throw new Error(`snapshot com campos não suportados: ${extra.join(', ')}`);
  return `jsonb_build_object('name', ${q(s.name)}, 'formationId', ${q(s.formationId)}, 'strategy', ${q(s.strategy)}, 'chemistry', ${s.chemistry}, 'starters', pg_temp.snap(${ids(s.starters)}), 'bench', pg_temp.snap(${ids(s.bench)}))`;
}

/** INSERT de várias linhas com um único ON CONFLICT por lote (seed compacto e idempotente). */
function upsert(table: string, cols: string[], rows: string[][], conflict: string, extraSet: string[] = [], batch = 100): string[] {
  const key = conflict.replace(/[()]/g, '').split(',').map((c) => c.trim());
  const set = [...cols.filter((c) => !key.includes(c)).map((c) => `${c} = excluded.${c}`), ...extraSet].join(', ');
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += batch) {
    const values = rows
      .slice(i, i + batch)
      .map((r) => `(${r.join(', ')})`)
      .join(',\n');
    out.push(`insert into craques.${table} (${cols.join(', ')}) values\n${values}\non conflict ${conflict} do update set ${set};`);
  }
  return out;
}

export function buildSeedSql(): string {
  const catalog = demoCatalog();
  const out: string[] = [];
  out.push('-- GERADO por scripts/generate-seed-sql.ts — não edite à mão (rode: npm run seed:sql)');
  out.push('-- Dados de DEMONSTRAÇÃO: jogadores e clubes fictícios, sem relação com pessoas ou marcas reais.');
  out.push('begin;');

  out.push('\n-- Formações');
  out.push(...upsert('formations', ['id', 'name', 'slots', 'style'], FORMATIONS.map((f) => [q(f.id), q(f.name), j(f.slots), j(f.style)]), '(id)', ['active = true']));

  out.push('\n-- Jogadores (catálogo demo)');
  out.push(
    ...upsert(
      'players',
      ['id', 'name', 'nationality', 'club', 'league', 'region', 'position', 'age', 'overall', 'potential', 'velocidade', 'finalizacao', 'passe', 'drible', 'defesa', 'fisico', 'rarity', 'market_value', 'category', 'source', 'look'],
      catalog.players.map((p) => {
        const a = p.attributes;
        return [
          ...[p.id, p.name, p.nationality, p.club, p.league, p.region, p.position, p.age, p.overall, p.potential, a.velocidade, a.finalizacao, a.passe, a.drible, a.defesa, a.fisico, p.rarity, p.marketValue, p.category, p.source].map(q),
          j(p.look),
        ];
      }),
      '(id)',
      ['updated_at = now()'],
    ),
  );

  out.push('\n-- Missões diárias');
  out.push(
    ...upsert(
      'missions',
      ['id', 'title', 'metric', 'target', 'reward_coins', 'reward_pack', 'icon', 'sort'],
      DAILY_MISSIONS.map((m, i) => [q(m.id), q(m.title), q(m.metric), String(m.target), String(m.reward.coins ?? 0), q(m.reward.pack ?? null), q(m.icon), String(i)]),
      '(id)',
      ['active = true'],
    ),
  );

  out.push('\n-- Conquistas');
  out.push(
    ...upsert(
      'achievements',
      ['id', 'title', 'description', 'icon', 'reward_coins', 'reward_pack'],
      ACHIEVEMENTS.map((a) => [q(a.id), q(a.title), q(a.description), q(a.icon), String(a.reward.coins ?? 0), q(a.reward.pack ?? null)]),
      '(id)',
    ),
  );

  out.push('\n-- Coleções do álbum');
  out.push(
    ...upsert(
      'collections',
      ['id', 'title', 'player_ids', 'reward_coins', 'reward_pack'],
      buildCollections(catalog).map((c) => [q(c.id), q(c.title), arr(c.playerIds), String(c.reward.coins ?? 0), q(c.reward.pack ?? null)]),
      '(id)',
    ),
  );

  out.push('\n-- Clubes adversários (IA) com o snapshot usado pelo motor de partidas');
  out.push(SNAP_FN);
  const opponents = listOpponents(catalog);
  if (DEMO_CLUBS.length !== opponents.length) throw new Error('adversários inconsistentes');
  out.push(
    ...upsert(
      'clubs',
      ['is_ai', 'ai_key', 'name', 'short_name', 'primary_color', 'secondary_color', 'formation_id', 'ai_difficulty', 'ai_overall', 'ai_kit', 'ai_strategy', 'ai_snapshot'],
      opponents.map((o) => ['true', q(o.id), q(o.name), q(shortNameOf(o.name)), q(o.kit[0]), q(o.kit[1]), q(o.formationId), q(o.difficulty), String(o.overall), arr(o.kit), q(o.strategy), snapshotSql(opponentSnapshot(o, catalog))]),
      '(ai_key)',
      [],
      16,
    ),
  );

  out.push('\n-- Escalação inicial da academia (mesma que o app calcula no modo local)');
  const cards: OwnedCard[] = STARTER_PLAYER_IDS.map((playerId) => ({ id: playerId, playerId, origin: 'inicial', acquiredAt: '', level: 1, xp: 0, pricePaid: 0 }));
  const lu = autoLineup('4-3-3', cards, catalog);
  const starter = { formationId: lu.formationId, starters: lu.starters, bench: lu.bench, captain: lu.captainId, penalty: lu.penaltyTakerId, freeKick: lu.freeKickTakerId, corner: lu.cornerTakerId };
  out.push(...upsert('game_config', ['key', 'value'], [[q('starter_lineup'), j(starter)]], '(key)'));

  out.push('\n-- Competições (modos FICTÍCIOS na versão 1)');
  const comps: [string, string, string][] = [
    ['liga-nacional', 'Liga Nacional Craques (fictícia)', 'nacional'],
    ['copa-nacional', 'Copa Nacional Craques (fictícia)', 'copa'],
    ['taca-continental-sul', 'Taça Continental Sul (fictícia)', 'continental'],
    ['liga-campeoes', 'Liga dos Campeões Craques (fictícia)', 'continental'],
    ['copa-mundial', 'Copa Mundial de Clubes Craques (fictícia)', 'mundial'],
    ['torneio-ferias', 'Torneio de Férias (especial)', 'especial'],
  ];
  out.push(...upsert('competitions', ['id', 'name', 'type'], comps.map((c) => c.map(q)), '(id)'));

  out.push('\n-- Quiz Escolar (gabarito fica SOMENTE no servidor; a tabela não é legível pelo app)');
  out.push(
    ...upsert(
      'quiz_questions',
      ['id', 'subject', 'level', 'topic', 'prompt', 'options', 'answer', 'explanation'],
      QUIZ_QUESTIONS.map((qq) => [q(qq.id), q(qq.subject), q(qq.level), q(qq.topic), q(qq.prompt), j(qq.options), String(qq.answer), q(qq.explanation)]),
      '(id)',
      ['active = true'],
    ),
  );

  out.push('\ncommit;\n');
  return out.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const target = new URL('../supabase/seed.sql', import.meta.url);
  writeFileSync(target, buildSeedSql());
  console.log(`seed gerado: ${fileURLToPath(target)}`);
}
