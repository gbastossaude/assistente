-- =============================================================================
-- CRAQUES FC — 0001 · Esquema (tabelas, constraints, índices, chaves estrangeiras)
-- =============================================================================
-- Tudo do jogo fica no schema próprio `craques`, para conviver com outros sistemas
-- no mesmo projeto Supabase sem tocar em nenhum objeto deles (public, auth…).
create extension if not exists pgcrypto with schema extensions;
create schema if not exists craques;
revoke all on schema craques from public, anon;
grant usage on schema craques to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Catálogos (somente leitura para o app)
-- ---------------------------------------------------------------------------
create table craques.formations (
  id text primary key,
  name text not null,
  slots jsonb not null check (jsonb_typeof(slots) = 'array' and jsonb_array_length(slots) = 11),
  style jsonb not null,
  active boolean not null default true
);

create table craques.players (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  name text not null check (char_length(name) between 2 and 60),
  nationality char(3) not null check (nationality ~ '^[A-Z]{3}$'),
  club text not null,
  league text not null,
  region text not null check (region in ('brasil', 'america-do-sul', 'europa', 'outras')),
  position text not null check (position in ('GOL', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA')),
  age int not null check (age between 15 and 45),
  overall int not null check (overall between 1 and 99),
  potential int not null check (potential between overall and 99),
  velocidade int not null check (velocidade between 1 and 99),
  finalizacao int not null check (finalizacao between 1 and 99),
  passe int not null check (passe between 1 and 99),
  drible int not null check (drible between 1 and 99),
  defesa int not null check (defesa between 1 and 99),
  fisico int not null check (fisico between 1 and 99),
  rarity text not null check (rarity in ('comum', 'raro', 'epico', 'lendario')),
  market_value int not null check (market_value > 0),
  category text not null check (category in ('atual', 'historico', 'academia')),
  -- procedência: demo (fictício), csv (importado), api (fonte licenciada)
  source text not null check (source in ('demo', 'csv', 'api')),
  look jsonb not null,
  updated_at timestamptz not null default now(),
  -- raridade coerente com as faixas oficiais (academia pode ficar abaixo de 65)
  constraint players_rarity_matches_overall check (
    rarity = case when overall >= 92 then 'lendario' when overall >= 85 then 'epico' when overall >= 75 then 'raro' else 'comum' end
  )
);
create index players_market_idx on craques.players (category, overall desc);
create index players_rarity_idx on craques.players (rarity) where category <> 'academia';

create table craques.missions (
  id text primary key,
  title text not null,
  metric text not null check (metric in ('partidas', 'vitorias', 'gols', 'pacotes', 'mercado', 'escalacao', 'quiz')),
  target int not null check (target > 0),
  reward_coins int not null default 0 check (reward_coins >= 0),
  reward_pack text check (reward_pack in ('bronze', 'prata', 'ouro', 'lendario')),
  icon text not null default '⭐',
  sort int not null default 0,
  active boolean not null default true
);

create table craques.achievements (
  id text primary key,
  title text not null,
  description text not null,
  icon text not null,
  reward_coins int not null default 0 check (reward_coins >= 0),
  reward_pack text check (reward_pack in ('bronze', 'prata', 'ouro', 'lendario'))
);

create table craques.collections (
  id text primary key,
  title text not null,
  player_ids text[] not null check (cardinality(player_ids) > 0),
  reward_coins int not null default 0 check (reward_coins >= 0),
  reward_pack text check (reward_pack in ('bronze', 'prata', 'ouro', 'lendario'))
);

create table craques.competitions (
  id text primary key,
  name text not null,
  type text not null check (type in ('nacional', 'copa', 'continental', 'mundial', 'especial')),
  format jsonb not null default '{}'::jsonb,
  season int not null default 1,
  status text not null default 'planejada' check (status in ('planejada', 'ativa', 'encerrada')),
  -- competições fictícias inspiradas em formatos esportivos (sem marcas oficiais)
  is_fictional boolean not null default true check (is_fictional)
);

create table craques.game_config (
  key text primary key,
  value jsonb not null
);

-- ---------------------------------------------------------------------------
-- Conta do responsável
-- ---------------------------------------------------------------------------
create table craques.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'guardian' check (role = 'guardian'),
  child_nickname text check (char_length(child_nickname) between 2 and 20),
  consent_version text,
  consent_at timestamptz,
  pin_hash text,
  pin_failed_count int not null default 0 check (pin_failed_count >= 0),
  pin_locked_until timestamptz,
  daily_limit_minutes int not null default 60 check (daily_limit_minutes between 0 and 600),
  usage_day date,
  usage_seconds int not null default 0 check (usage_seconds >= 0),
  usage_extra_minutes int not null default 0 check (usage_extra_minutes between 0 and 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Clubes (do usuário e adversários controlados pelo jogo)
-- ---------------------------------------------------------------------------
create table craques.clubs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references craques.profiles (id) on delete cascade,
  is_ai boolean not null default false,
  ai_key text unique,
  name text not null check (char_length(name) between 3 and 40),
  short_name text not null check (short_name ~ '^[A-Z0-9]{2,4}$'),
  primary_color text not null check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text not null check (secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  crest text not null default 'escudo' check (crest in ('escudo', 'circulo', 'diamante')),
  symbol text not null default 'estrela' check (symbol in ('estrela', 'raio', 'coroa', 'bola', 'leao', 'aguia')),
  level int not null default 1 check (level >= 1),
  xp int not null default 0 check (xp >= 0),
  formation_id text not null default '4-3-3' references craques.formations (id),
  captain_card_id uuid,
  penalty_taker_card_id uuid,
  free_kick_taker_card_id uuid,
  corner_taker_card_id uuid,
  played int not null default 0 check (played >= 0),
  wins int not null default 0 check (wins >= 0),
  draws int not null default 0 check (draws >= 0),
  losses int not null default 0 check (losses >= 0),
  goals_for int not null default 0 check (goals_for >= 0),
  goals_against int not null default 0 check (goals_against >= 0),
  packs_opened int not null default 0 check (packs_opened >= 0),
  bought int not null default 0 check (bought >= 0),
  sold int not null default 0 check (sold >= 0),
  missions_day date,
  -- adversários (is_ai): dados prontos para o motor de partidas
  ai_difficulty text check (ai_difficulty in ('facil', 'medio', 'dificil', 'lenda')),
  ai_overall int,
  ai_kit text[],
  ai_strategy text,
  ai_snapshot jsonb,
  founded_at timestamptz not null default now(),
  constraint clubs_owner_xor_ai check ((is_ai and owner_id is null and ai_key is not null and ai_snapshot is not null) or (not is_ai and owner_id is not null)),
  constraint clubs_played_sum check (played = wins + draws + losses)
);

create table craques.stadiums (
  club_id uuid primary key references craques.clubs (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 60),
  capacity int not null default 5000 check (capacity between 1000 and 120000),
  level int not null default 1 check (level between 1 and 10),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Cartas e escalação
-- ---------------------------------------------------------------------------
create table craques.player_cards (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  player_id text not null references craques.players (id),
  origin text not null check (origin in ('inicial', 'pacote', 'mercado', 'recompensa', 'academia', 'quiz')),
  level int not null default 1 check (level between 1 and 10),
  xp int not null default 0 check (xp >= 0),
  price_paid int not null default 0 check (price_paid >= 0),
  acquired_at timestamptz not null default now(),
  -- impossível ter o mesmo jogador duas vezes no elenco
  constraint player_cards_unique_player unique (club_id, player_id)
);
create index player_cards_club_idx on craques.player_cards (club_id);

alter table craques.clubs
  add constraint clubs_captain_fk foreign key (captain_card_id) references craques.player_cards (id) on delete set null,
  add constraint clubs_penalty_fk foreign key (penalty_taker_card_id) references craques.player_cards (id) on delete set null,
  add constraint clubs_free_kick_fk foreign key (free_kick_taker_card_id) references craques.player_cards (id) on delete set null,
  add constraint clubs_corner_fk foreign key (corner_taker_card_id) references craques.player_cards (id) on delete set null;

create table craques.squad_players (
  card_id uuid primary key references craques.player_cards (id) on delete cascade,
  club_id uuid not null references craques.clubs (id) on delete cascade,
  role text not null check (role in ('titular', 'reserva')),
  slot int not null,
  constraint squad_slot_range check ((role = 'titular' and slot between 0 and 10) or (role = 'reserva' and slot between 0 and 6)),
  constraint squad_slot_unique unique (club_id, role, slot)
);

-- ---------------------------------------------------------------------------
-- Economia: carteira + livro-razão imutável + transferências
-- ---------------------------------------------------------------------------
create table craques.wallets (
  club_id uuid primary key references craques.clubs (id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  last_seq bigint not null default 0 check (last_seq >= 0),
  updated_at timestamptz not null default now()
);

create table craques.transactions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  seq bigint not null check (seq > 0),
  amount int not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  kind text not null check (kind in ('inicial', 'compra', 'venda', 'partida', 'missao', 'conquista', 'repetida', 'colecao')),
  description text not null,
  ref text,
  created_at timestamptz not null default now(),
  constraint transactions_seq_unique unique (club_id, seq)
);
create index transactions_club_idx on craques.transactions (club_id, seq desc);

create table craques.transfers (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  request_id uuid not null,
  type text not null check (type in ('compra', 'venda')),
  player_id text not null references craques.players (id),
  card_id uuid,
  price int not null check (price > 0),
  created_at timestamptz not null default now(),
  -- idempotência: a mesma requisição nunca é processada duas vezes
  constraint transfers_request_unique unique (club_id, request_id)
);
create index transfers_club_idx on craques.transfers (club_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Partidas
-- ---------------------------------------------------------------------------
create table craques.matches (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  opponent_club_id uuid not null references craques.clubs (id),
  competition_id text references craques.competitions (id),
  mode text not null check (mode in ('auto', 'interativo')),
  difficulty text not null check (difficulty in ('facil', 'medio', 'dificil', 'lenda')),
  seed bigint not null check (seed between 0 and 4294967295),
  input jsonb not null,
  status text not null default 'em_andamento' check (status in ('em_andamento', 'finalizada', 'abandonada')),
  goals_for int check (goals_for >= 0),
  goals_against int check (goals_against >= 0),
  outcome text check (outcome in ('vitoria', 'empate', 'derrota')),
  coins int not null default 0 check (coins >= 0),
  mvp_name text,
  result jsonb,
  decisions jsonb,
  validated boolean not null default false,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint matches_finished_has_score check (status = 'em_andamento' or (goals_for is not null and goals_against is not null and outcome is not null and finished_at is not null))
);
create index matches_club_idx on craques.matches (club_id, started_at desc);
create unique index matches_one_in_progress on craques.matches (club_id) where status = 'em_andamento';

create table craques.match_events (
  id bigint generated always as identity primary key,
  match_id uuid not null references craques.matches (id) on delete cascade,
  minute int not null check (minute between 0 and 90),
  type text not null,
  side text check (side in ('home', 'away')),
  player_card text,
  text text not null
);
create index match_events_match_idx on craques.match_events (match_id);

create table craques.standings (
  competition_id text not null references craques.competitions (id) on delete cascade,
  club_id uuid not null references craques.clubs (id) on delete cascade,
  played int not null default 0 check (played >= 0),
  wins int not null default 0 check (wins >= 0),
  draws int not null default 0 check (draws >= 0),
  losses int not null default 0 check (losses >= 0),
  goals_for int not null default 0 check (goals_for >= 0),
  goals_against int not null default 0 check (goals_against >= 0),
  points int generated always as (wins * 3 + draws) stored,
  primary key (competition_id, club_id)
);

-- ---------------------------------------------------------------------------
-- Progressão: missões, recompensas (pacotes), álbum, coleções, conquistas, treinos
-- ---------------------------------------------------------------------------
create table craques.player_missions (
  club_id uuid not null references craques.clubs (id) on delete cascade,
  mission_id text not null references craques.missions (id),
  day date not null,
  progress int not null default 0 check (progress >= 0),
  claimed_at timestamptz,
  primary key (club_id, mission_id, day)
);

create table craques.rewards (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  kind text not null default 'pacote' check (kind = 'pacote'),
  pack_type text not null check (pack_type in ('bronze', 'prata', 'ouro', 'lendario')),
  origin text not null,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  contents jsonb,
  constraint rewards_opened_has_contents check ((opened_at is null) = (contents is null))
);
create index rewards_unopened_idx on craques.rewards (club_id) where opened_at is null;

create table craques.album_entries (
  club_id uuid not null references craques.clubs (id) on delete cascade,
  player_id text not null references craques.players (id),
  first_at timestamptz not null default now(),
  total int not null default 1 check (total >= 1),
  duplicates int not null default 0 check (duplicates >= 0 and duplicates < total),
  primary key (club_id, player_id)
);

create table craques.club_collections (
  club_id uuid not null references craques.clubs (id) on delete cascade,
  collection_id text not null references craques.collections (id),
  claimed_at timestamptz not null default now(),
  primary key (club_id, collection_id)
);

create table craques.club_achievements (
  club_id uuid not null references craques.clubs (id) on delete cascade,
  achievement_id text not null references craques.achievements (id),
  unlocked_at timestamptz not null default now(),
  claimed_at timestamptz,
  primary key (club_id, achievement_id)
);

create table craques.training_sessions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  card_id uuid not null references craques.player_cards (id) on delete cascade,
  kind text not null check (kind in ('velocidade', 'finalizacao', 'passe', 'drible', 'defesa', 'fisico')),
  xp_gain int not null check (xp_gain between 1 and 500),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create index training_sessions_club_idx on craques.training_sessions (club_id);

create table craques.history_events (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  kind text not null check (kind in ('clube', 'compra', 'venda', 'pacote', 'partida', 'missao', 'conquista', 'evolucao', 'colecao', 'quiz')),
  text text not null,
  card_id uuid,
  player_id text,
  created_at timestamptz not null default now()
);
create index history_events_club_idx on craques.history_events (club_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Auditoria (toda operação sensível registra quem, o quê e quando)
-- ---------------------------------------------------------------------------
create table craques.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  club_id uuid,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_club_idx on craques.audit_log (club_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Quiz Escolar (Português, Matemática, Ciências — 9 e 10 anos)
-- O gabarito (answer) fica SOMENTE aqui: a tabela não tem nenhuma política de leitura para o app.
-- ---------------------------------------------------------------------------
create table craques.quiz_questions (
  id text primary key check (id ~ '^[a-z]{2}-[fmdx]-[0-9]{2,3}$'),
  subject text not null check (subject in ('portugues', 'matematica', 'ciencias')),
  level text not null check (level in ('facil', 'medio', 'dificil', 'desafio')),
  topic text not null,
  prompt text not null check (char_length(prompt) between 5 and 300),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  answer int not null check (answer between 0 and 3),
  explanation text not null,
  active boolean not null default true
);
create index quiz_questions_level_subject_idx on craques.quiz_questions (level, subject) where active;

create table craques.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references craques.clubs (id) on delete cascade,
  question_id text not null references craques.quiz_questions (id),
  subject text not null,
  level text not null check (level in ('facil', 'medio', 'dificil', 'desafio')),
  day date not null,
  choice int check (choice between 0 and 3),
  correct boolean,
  reward_player_id text references craques.players (id),
  asked_at timestamptz not null default now(),
  answered_at timestamptz,
  constraint quiz_attempt_answered check ((answered_at is null) = (correct is null)),
  constraint quiz_reward_only_if_correct check (reward_player_id is null or correct)
);
create index quiz_attempts_club_day_idx on craques.quiz_attempts (club_id, day);
-- no máximo UMA pergunta em aberto por clube
create unique index quiz_attempts_one_pending on craques.quiz_attempts (club_id) where answered_at is null;
