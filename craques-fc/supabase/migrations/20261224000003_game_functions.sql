-- =============================================================================
-- CRAQUES FC — 0003 · Regras do jogo no servidor (funções RPC transacionais)
--
-- Espelham as regras de src/domain/*.ts (mesmos números e códigos de erro).
-- Erros: "CODIGO: mensagem" — o app converte o código em mensagem amigável.
-- Todas: SECURITY DEFINER + search_path vazio + lock do clube (serializa operações).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Utilitários puros
-- ---------------------------------------------------------------------------
create or replace function craques._today_br() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function craques._round_nice(v numeric) returns int
language sql immutable set search_path = '' as $$
  select case
    when v < 1000 then greatest(100, round(v / 50) * 50)
    when v < 10000 then round(v / 100) * 100
    when v < 100000 then round(v / 500) * 500
    else round(v / 1000) * 1000
  end::int
$$;

-- venda: 70% do valor (+3% por nível acima do 1) — igual a economy.ts/sellPrice
create or replace function craques._sell_price(p_value int, p_level int) returns int
language sql immutable set search_path = '' as $$
  select craques._round_nice(p_value * 0.7 * (1 + 0.03 * greatest(0, p_level - 1)))
$$;

create or replace function craques._xp_for_level(p_level int) returns int
language sql immutable set search_path = '' as $$ select 100 + (p_level - 1) * 50 $$;

create or replace function craques._rarity_rank(p_rarity text) returns int
language sql immutable set search_path = '' as $$
  select case p_rarity when 'comum' then 0 when 'raro' then 1 when 'epico' then 2 when 'lendario' then 3 end
$$;

create or replace function craques._position_group(p text) returns text
language sql immutable set search_path = '' as $$
  select case when p = 'GOL' then 'GK' when p in ('ZAG', 'LD', 'LE') then 'DEF' when p in ('VOL', 'MC', 'MEI') then 'MID' else 'ATT' end
$$;

-- adaptação à posição — igual a positions.ts/positionFit
create or replace function craques._position_fit(p_natural text, p_slot text) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when p_natural = p_slot then 1.0
    when p_natural = 'GOL' or p_slot = 'GOL' then 0.3
    when (p_natural, p_slot) in (
      ('ZAG','VOL'),('ZAG','LD'),('ZAG','LE'),('LD','ZAG'),('LD','PD'),('LD','LE'),('LE','ZAG'),('LE','PE'),('LE','LD'),
      ('VOL','MC'),('VOL','ZAG'),('MC','VOL'),('MC','MEI'),('MEI','MC'),('MEI','ATA'),('MEI','PD'),('MEI','PE'),
      ('PD','PE'),('PD','ATA'),('PD','MEI'),('PD','LD'),('PE','PD'),('PE','ATA'),('PE','MEI'),('PE','LE'),
      ('ATA','MEI'),('ATA','PD'),('ATA','PE')
    ) then 0.92
    when craques._position_group(p_natural) = craques._position_group(p_slot) then 0.8
    else 0.6
  end
$$;

-- overall efetivo da carta — igual a squad.ts/cardOverall
create or replace function craques._card_overall(p_overall int, p_potential int, p_level int) returns int
language sql immutable set search_path = '' as $$
  select least(greatest(p_potential, p_overall), p_overall + least(p_level, 10) - 1)
$$;

-- ---------------------------------------------------------------------------
-- Helpers transacionais (internos — sem EXECUTE para o app)
-- ---------------------------------------------------------------------------
create or replace function craques._audit(p_club uuid, p_action text, p_details jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into craques.audit_log (actor, club_id, action, details) values (auth.uid(), p_club, p_action, coalesce(p_details, '{}'::jsonb))
$$;

create or replace function craques._club_of(p_user uuid) returns craques.clubs
language plpgsql security definer set search_path = '' as $$
declare c craques.clubs;
begin
  if p_user is null then raise exception 'NAO_AUTENTICADO: entre com a conta do responsável'; end if;
  select * into c from craques.clubs where owner_id = p_user and not is_ai for update;
  if not found then raise exception 'ERRO_SERVIDOR: clube não encontrado'; end if;
  return c;
end;
$$;

-- lançamento no livro-razão (única forma de alterar o saldo)
create or replace function craques._wallet_post(p_club uuid, p_amount int, p_kind text, p_description text, p_ref text default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare w craques.wallets;
begin
  if p_amount is null or p_amount = 0 then raise exception 'VALOR_INVALIDO: valor do lançamento inválido'; end if;
  select * into w from craques.wallets where club_id = p_club for update;
  if not found then raise exception 'ERRO_SERVIDOR: carteira não encontrada'; end if;
  if w.balance + p_amount < 0 then raise exception 'SALDO_INSUFICIENTE: moedas insuficientes'; end if;
  perform set_config('craques.wallet_post', 'on', true);
  update craques.wallets set balance = balance + p_amount, last_seq = last_seq + 1 where club_id = p_club;
  perform set_config('craques.wallet_post', 'off', true);
  insert into craques.transactions (club_id, seq, amount, balance_after, kind, description, ref)
  values (p_club, w.last_seq + 1, p_amount, w.balance + p_amount, p_kind, p_description, p_ref);
  return w.balance + p_amount;
end;
$$;

create or replace function craques._history(p_club uuid, p_kind text, p_text text, p_card uuid default null, p_player text default null) returns void
language sql security definer set search_path = '' as $$
  insert into craques.history_events (club_id, kind, text, card_id, player_id) values (p_club, p_kind, p_text, p_card, p_player)
$$;

create or replace function craques._album_add(p_club uuid, p_player text, p_duplicate boolean) returns void
language sql security definer set search_path = '' as $$
  insert into craques.album_entries (club_id, player_id, total, duplicates)
  values (p_club, p_player, 1, case when p_duplicate then 1 else 0 end)
  on conflict (club_id, player_id) do update
    set total = craques.album_entries.total + 1,
        duplicates = craques.album_entries.duplicates + case when p_duplicate then 1 else 0 end
$$;

create or replace function craques._ensure_missions(p_club uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare d date := craques._today_br();
begin
  insert into craques.player_missions (club_id, mission_id, day)
  select p_club, m.id, d from craques.missions m where m.active
  on conflict do nothing;
  update craques.clubs set missions_day = d where id = p_club and missions_day is distinct from d;
end;
$$;

create or replace function craques._bump_mission(p_club uuid, p_metric text, p_amount int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_amount <= 0 then return; end if;
  perform craques._ensure_missions(p_club);
  update craques.player_missions pm
     set progress = least(m.target, pm.progress + p_amount)
    from craques.missions m
   where pm.mission_id = m.id and pm.club_id = p_club and pm.day = craques._today_br()
     and m.metric = p_metric and pm.claimed_at is null;
end;
$$;

create or replace function craques._add_pack(p_club uuid, p_type text, p_origin text) returns void
language sql security definer set search_path = '' as $$
  insert into craques.rewards (club_id, pack_type, origin) values (p_club, p_type, p_origin)
$$;

create or replace function craques._grant_reward(p_club uuid, p_coins int, p_pack text, p_kind text, p_origin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(p_coins, 0) > 0 then perform craques._wallet_post(p_club, p_coins, p_kind, p_origin); end if;
  if p_pack is not null then perform craques._add_pack(p_club, p_pack, p_origin); end if;
end;
$$;

-- XP da carta com subida de nível (máx. 10) — igual a game.ts/giveCardXp
create or replace function craques._give_card_xp(p_card uuid, p_xp int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c craques.player_cards;
  v_level int;
  v_xp int;
  v_name text;
begin
  select * into c from craques.player_cards where id = p_card for update;
  if not found or p_xp <= 0 then return; end if;
  select name into v_name from craques.players where id = c.player_id;
  v_level := c.level;
  v_xp := c.xp + p_xp;
  while v_level < 10 and v_xp >= craques._xp_for_level(v_level) loop
    v_xp := v_xp - craques._xp_for_level(v_level);
    v_level := v_level + 1;
    perform craques._history(c.club_id, 'evolucao', format('%s subiu para o nível %s!', v_name, v_level), c.id, c.player_id);
  end loop;
  if v_level >= 10 then v_xp := 0; end if;
  update craques.player_cards set level = v_level, xp = v_xp where id = p_card;
end;
$$;

-- overall do time (média dos 11 slots ajustada pela posição) — igual a squad.ts/teamOverall
create or replace function craques._team_overall(p_club uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(round(sum(craques._card_overall(p.overall, p.potential, pc.level) * craques._position_fit(p.position, f.slots -> sp.slot ->> 'role')) / 11.0), 0)::int
    from craques.squad_players sp
    join craques.player_cards pc on pc.id = sp.card_id
    join craques.players p on p.id = pc.player_id
    join craques.clubs c on c.id = sp.club_id
    join craques.formations f on f.id = c.formation_id
   where sp.club_id = p_club and sp.role = 'titular'
$$;

-- conquistas — mesmas condições de progression.ts/ACHIEVEMENTS
create or replace function craques._evaluate_achievements(p_club uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs;
  v_album int;
begin
  select * into c from craques.clubs where id = p_club;
  select count(*) into v_album from craques.album_entries where club_id = p_club;
  insert into craques.club_achievements (club_id, achievement_id)
  select p_club, a.id from craques.achievements a
   where (a.id = 'primeira-vitoria' and c.wins >= 1)
      or (a.id = 'dez-vitorias' and c.wins >= 10)
      or (a.id = 'artilheiro' and c.goals_for >= 25)
      or (a.id = 'colecionador-25' and v_album >= 25)
      or (a.id = 'colecionador-100' and v_album >= 100)
      or (a.id = 'negociante' and c.bought + c.sold >= 10)
      or (a.id = 'time-forte' and craques._team_overall(p_club) >= 75)
      or (a.id = 'estudioso' and (select count(*) from craques.quiz_attempts qa where qa.club_id = p_club and qa.correct) >= 20)
  on conflict do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- Estado completo do jogo (mesmo formato de GameState em src/domain/types.ts)
-- ---------------------------------------------------------------------------
create or replace function craques.get_game_state_for(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs;
  pr craques.profiles;
  v jsonb;
begin
  select * into c from craques.clubs where owner_id = p_user and not is_ai;
  if not found then return null; end if;
  select * into pr from craques.profiles where id = p_user;
  perform craques._ensure_missions(c.id);

  select jsonb_build_object(
    'schemaVersion', 1,
    'profile', jsonb_build_object('nickname', coalesce(pr.child_nickname, 'Técnico'), 'createdAt', pr.created_at),
    'club', jsonb_build_object('name', c.name, 'shortName', c.short_name, 'primary', c.primary_color, 'secondary', c.secondary_color,
                               'crest', c.crest, 'symbol', c.symbol, 'level', c.level, 'xp', c.xp, 'foundedAt', c.founded_at),
    'stadium', (select jsonb_build_object('name', s.name, 'capacity', s.capacity, 'level', s.level) from craques.stadiums s where s.club_id = c.id),
    'cards', coalesce((select jsonb_agg(jsonb_build_object('id', pc.id, 'playerId', pc.player_id, 'origin', pc.origin, 'acquiredAt', pc.acquired_at,
                                                           'level', pc.level, 'xp', pc.xp, 'pricePaid', pc.price_paid) order by pc.acquired_at, pc.id)
                         from craques.player_cards pc where pc.club_id = c.id), '[]'::jsonb),
    'lineup', jsonb_build_object(
      'formationId', c.formation_id,
      'starters', (select jsonb_agg(sp.card_id order by g.s) from generate_series(0, 10) g(s)
                     left join craques.squad_players sp on sp.club_id = c.id and sp.role = 'titular' and sp.slot = g.s),
      'bench', coalesce((select jsonb_agg(sp.card_id order by sp.slot) from craques.squad_players sp where sp.club_id = c.id and sp.role = 'reserva'), '[]'::jsonb),
      'captainId', c.captain_card_id, 'penaltyTakerId', c.penalty_taker_card_id,
      'freeKickTakerId', c.free_kick_taker_card_id, 'cornerTakerId', c.corner_taker_card_id),
    'wallet', jsonb_build_object(
      'balance', (select balance from craques.wallets w where w.club_id = c.id),
      'ledger', coalesce((select jsonb_agg(x.e order by x.seq) from (
          select t.seq, jsonb_build_object('id', t.id, 'seq', t.seq, 'at', t.created_at, 'amount', t.amount, 'balanceAfter', t.balance_after,
                                           'kind', t.kind, 'description', t.description, 'ref', t.ref, 'prevHash', '', 'hash', '') as e
            from craques.transactions t where t.club_id = c.id order by t.seq desc limit 150) x), '[]'::jsonb)),
    'album', coalesce((select jsonb_object_agg(a.player_id, jsonb_build_object('firstAt', a.first_at, 'total', a.total, 'duplicates', a.duplicates))
                         from craques.album_entries a where a.club_id = c.id), '{}'::jsonb),
    'packs', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'type', r.pack_type, 'origin', r.origin, 'earnedAt', r.created_at) order by r.created_at)
                         from craques.rewards r where r.club_id = c.id and r.opened_at is null), '[]'::jsonb),
    'packHistory', coalesce((select jsonb_agg(x.e order by x.opened_at desc) from (
          select r.opened_at, jsonb_build_object('id', r.id, 'type', r.pack_type, 'openedAt', r.opened_at, 'players', r.contents) as e
            from craques.rewards r where r.club_id = c.id and r.opened_at is not null order by r.opened_at desc limit 30) x), '[]'::jsonb),
    'missionsDay', craques._today_br(),
    'missions', coalesce((select jsonb_agg(jsonb_build_object('missionId', pm.mission_id, 'progress', pm.progress, 'claimed', pm.claimed_at is not null) order by m.sort, m.id)
                            from craques.player_missions pm join craques.missions m on m.id = pm.mission_id
                           where pm.club_id = c.id and pm.day = craques._today_br()), '[]'::jsonb),
    'achievements', coalesce((select jsonb_object_agg(ca.achievement_id, jsonb_build_object('unlockedAt', ca.unlocked_at, 'claimed', ca.claimed_at is not null))
                                from craques.club_achievements ca where ca.club_id = c.id), '{}'::jsonb),
    'collectionsClaimed', coalesce((select jsonb_agg(cc.collection_id) from craques.club_collections cc where cc.club_id = c.id), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(x.e order by x.started_at desc) from (
          select m.started_at, jsonb_build_object('id', m.id, 'playedAt', coalesce(m.finished_at, m.started_at), 'mode', m.mode,
                                                  'opponentId', o.ai_key, 'opponentName', o.name, 'goalsFor', m.goals_for, 'goalsAgainst', m.goals_against,
                                                  'outcome', m.outcome, 'coins', m.coins, 'mvpName', coalesce(m.mvp_name, '—'), 'validated', m.validated) as e
            from craques.matches m join craques.clubs o on o.id = m.opponent_club_id
           where m.club_id = c.id and m.status <> 'em_andamento' order by m.started_at desc limit 60) x), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(x.e order by x.created_at desc) from (
          select h.created_at, jsonb_strip_nulls(jsonb_build_object('id', h.id, 'at', h.created_at, 'kind', h.kind, 'text', h.text, 'cardId', h.card_id, 'playerId', h.player_id)) as e
            from craques.history_events h where h.club_id = c.id order by h.created_at desc limit 200) x), '[]'::jsonb),
    'stats', jsonb_build_object('played', c.played, 'wins', c.wins, 'draws', c.draws, 'losses', c.losses, 'goalsFor', c.goals_for,
                                'goalsAgainst', c.goals_against, 'packsOpened', c.packs_opened, 'bought', c.bought, 'sold', c.sold),
    'processedRequests', '[]'::jsonb,
    'quiz', craques._quiz_state(c.id)
  ) into v;
  return v;
end;
$$;

create or replace function craques.get_game_state() returns jsonb
language sql security definer set search_path = '' as $$ select craques.get_game_state_for(auth.uid()) $$;

-- ---------------------------------------------------------------------------
-- Criação do clube (bônus inicial, 18 jogadores da academia, escalação padrão)
-- ---------------------------------------------------------------------------
create or replace function craques.create_club(
  p_nickname text, p_club_name text, p_short_name text, p_primary text, p_secondary text,
  p_crest text, p_symbol text, p_consent_version text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_club uuid;
  v_cfg jsonb;
  v_map jsonb := '{}'::jsonb;
  v_card uuid;
  v_pid text;
  i int;
begin
  if v_user is null then raise exception 'NAO_AUTENTICADO: entre com a conta do responsável'; end if;
  if char_length(trim(coalesce(p_nickname, ''))) not between 2 and 20 then raise exception 'VALOR_INVALIDO: o apelido precisa ter de 2 a 20 letras'; end if;
  if char_length(trim(coalesce(p_club_name, ''))) not between 3 and 30 then raise exception 'VALOR_INVALIDO: o nome do clube precisa ter de 3 a 30 letras'; end if;
  if coalesce(p_consent_version, '') = '' then raise exception 'VALOR_INVALIDO: consentimento do responsável obrigatório'; end if;
  if exists (select 1 from craques.clubs where owner_id = v_user) then raise exception 'REQUISICAO_DUPLICADA: o clube já foi criado'; end if;

  insert into craques.profiles (id) values (v_user) on conflict (id) do nothing;
  update craques.profiles
     set child_nickname = trim(p_nickname),
         consent_version = p_consent_version,
         consent_at = coalesce(consent_at, now()),
         updated_at = now()
   where id = v_user;

  insert into craques.clubs (owner_id, name, short_name, primary_color, secondary_color, crest, symbol, formation_id)
  values (v_user, trim(p_club_name), coalesce(nullif(upper(left(trim(p_short_name), 4)), ''), 'CFC'), p_primary, p_secondary, p_crest, p_symbol, '4-3-3')
  returning id into v_club;

  insert into craques.stadiums (club_id, name) values (v_club, left('Arena ' || trim(p_club_name), 60));
  insert into craques.wallets (club_id) values (v_club);
  perform craques._wallet_post(v_club, 20000, 'inicial', 'Bônus de fundação do clube');

  for v_pid in select id from craques.players where category = 'academia' order by id loop
    insert into craques.player_cards (club_id, player_id, origin) values (v_club, v_pid, 'inicial') returning id into v_card;
    v_map := v_map || jsonb_build_object(v_pid, v_card);
  end loop;
  if (select count(*) from jsonb_object_keys(v_map)) <> 18 then raise exception 'ERRO_SERVIDOR: catálogo da academia incompleto (rode o seed)'; end if;

  -- escalação inicial calculada pelo motor (seed: game_config.starter_lineup)
  select value into v_cfg from craques.game_config where key = 'starter_lineup';
  if v_cfg is null then raise exception 'ERRO_SERVIDOR: configuração starter_lineup ausente (rode o seed)'; end if;
  for i in 0..10 loop
    insert into craques.squad_players (card_id, club_id, role, slot) values ((v_map ->> (v_cfg -> 'starters' ->> i))::uuid, v_club, 'titular', i);
  end loop;
  for i in 0..jsonb_array_length(v_cfg -> 'bench') - 1 loop
    insert into craques.squad_players (card_id, club_id, role, slot) values ((v_map ->> (v_cfg -> 'bench' ->> i))::uuid, v_club, 'reserva', i);
  end loop;
  update craques.clubs set
    formation_id = v_cfg ->> 'formationId',
    captain_card_id = (v_map ->> (v_cfg ->> 'captain'))::uuid,
    penalty_taker_card_id = (v_map ->> (v_cfg ->> 'penalty'))::uuid,
    free_kick_taker_card_id = (v_map ->> (v_cfg ->> 'freeKick'))::uuid,
    corner_taker_card_id = (v_map ->> (v_cfg ->> 'corner'))::uuid
  where id = v_club;

  perform craques._add_pack(v_club, 'prata', 'Presente de boas-vindas');
  perform craques._ensure_missions(v_club);
  perform craques._history(v_club, 'clube', format('%s foi fundado! 18 jogadores da academia assinaram contrato.', trim(p_club_name)));
  perform craques._audit(v_club, 'create_club', jsonb_build_object('consent_version', p_consent_version));
  return craques.get_game_state_for(v_user);
end;
$$;

-- ---------------------------------------------------------------------------
-- Mercado
-- ---------------------------------------------------------------------------
create or replace function craques.market_buy(p_player_id text, p_request_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  p craques.players;
  v_card uuid;
  v_bench int;
begin
  if p_request_id is null then raise exception 'VALOR_INVALIDO: identificador da operação ausente'; end if;
  if exists (select 1 from craques.transfers where club_id = c.id and request_id = p_request_id) then raise exception 'REQUISICAO_DUPLICADA: operação já realizada'; end if;
  select * into p from craques.players where id = p_player_id;
  if not found then raise exception 'JOGADOR_INEXISTENTE: jogador não encontrado'; end if;
  if p.category <> 'atual' then raise exception 'INDISPONIVEL_NO_MERCADO: jogador não está à venda'; end if;
  if exists (select 1 from craques.player_cards where club_id = c.id and player_id = p.id) then raise exception 'JOGADOR_JA_NO_ELENCO: jogador já está no elenco'; end if;
  if (select count(*) from craques.player_cards where club_id = c.id) >= 30 then raise exception 'ELENCO_CHEIO: elenco cheio'; end if;

  insert into craques.player_cards (club_id, player_id, origin, price_paid) values (c.id, p.id, 'mercado', p.market_value) returning id into v_card;
  perform craques._wallet_post(c.id, -p.market_value, 'compra', 'Contratação de ' || p.name, v_card::text);
  insert into craques.transfers (club_id, request_id, type, player_id, card_id, price) values (c.id, p_request_id, 'compra', p.id, v_card, p.market_value);

  select count(*) into v_bench from craques.squad_players where club_id = c.id and role = 'reserva';
  if v_bench < 7 then
    insert into craques.squad_players (card_id, club_id, role, slot)
    select v_card, c.id, 'reserva', min(s) from generate_series(0, 6) s
     where not exists (select 1 from craques.squad_players sp where sp.club_id = c.id and sp.role = 'reserva' and sp.slot = s);
  end if;

  perform craques._album_add(c.id, p.id, false);
  update craques.clubs set bought = bought + 1 where id = c.id;
  perform craques._bump_mission(c.id, 'mercado', 1);
  perform craques._history(c.id, 'compra', format('Contratou %s (%s) por %s moedas', p.name, p.overall, to_char(p.market_value, 'FM999G999G999')), v_card, p.id);
  perform craques._evaluate_achievements(c.id);
  perform craques._audit(c.id, 'market_buy', jsonb_build_object('player_id', p.id, 'price', p.market_value, 'request_id', p_request_id));
  return craques.get_game_state_for(auth.uid());
end;
$$;

create or replace function craques.market_sell(p_card_id uuid, p_request_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  pc craques.player_cards;
  p craques.players;
  v_price int;
begin
  if p_request_id is null then raise exception 'VALOR_INVALIDO: identificador da operação ausente'; end if;
  if exists (select 1 from craques.transfers where club_id = c.id and request_id = p_request_id) then raise exception 'REQUISICAO_DUPLICADA: operação já realizada'; end if;
  select * into pc from craques.player_cards where id = p_card_id and club_id = c.id for update;
  if not found then raise exception 'CARTA_INEXISTENTE: carta não está no elenco'; end if;
  if exists (select 1 from craques.squad_players where card_id = pc.id and role = 'titular') then raise exception 'CARTA_NA_ESCALACAO: jogador é titular'; end if;
  if (select count(*) from craques.player_cards where club_id = c.id) - 1 < 14 then raise exception 'ELENCO_MINIMO: elenco mínimo de 14 jogadores'; end if;
  select * into p from craques.players where id = pc.player_id;
  v_price := craques._sell_price(p.market_value, pc.level);

  delete from craques.player_cards where id = pc.id; -- cascata remove do banco de reservas
  perform craques._wallet_post(c.id, v_price, 'venda', 'Venda de ' || p.name, pc.id::text);
  insert into craques.transfers (club_id, request_id, type, player_id, card_id, price) values (c.id, p_request_id, 'venda', p.id, pc.id, v_price);
  update craques.clubs set sold = sold + 1 where id = c.id;
  perform craques._bump_mission(c.id, 'mercado', 1);
  perform craques._history(c.id, 'venda', format('Vendeu %s por %s moedas', p.name, to_char(v_price, 'FM999G999G999')), pc.id, p.id);
  perform craques._evaluate_achievements(c.id);
  perform craques._audit(c.id, 'market_sell', jsonb_build_object('card_id', pc.id, 'player_id', p.id, 'price', v_price, 'request_id', p_request_id));
  return craques.get_game_state_for(auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Escalação
-- ---------------------------------------------------------------------------
create or replace function craques.save_lineup(
  p_formation_id text, p_starters uuid[], p_bench uuid[],
  p_captain uuid, p_penalty uuid, p_free_kick uuid, p_corner uuid
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  v_all uuid[];
  v_role uuid;
  i int;
begin
  if not exists (select 1 from craques.formations where id = p_formation_id and active) then raise exception 'FORMACAO_INVALIDA: formação inválida'; end if;
  if coalesce(array_length(p_starters, 1), 0) <> 11 then raise exception 'ESCALACAO_INVALIDA: a escalação precisa de 11 posições'; end if;
  if coalesce(array_length(p_bench, 1), 0) > 7 then raise exception 'ESCALACAO_INVALIDA: no máximo 7 reservas'; end if;
  select array_agg(x) into v_all from unnest(p_starters || coalesce(p_bench, '{}')) x where x is not null;
  if v_all is not null then
    if (select count(distinct x) from unnest(v_all) x) <> cardinality(v_all) then raise exception 'ESCALACAO_INVALIDA: jogador repetido'; end if;
    if exists (select 1 from unnest(v_all) x where not exists (select 1 from craques.player_cards pc where pc.id = x and pc.club_id = c.id)) then
      raise exception 'CARTA_INEXISTENTE: carta não está no elenco';
    end if;
  end if;
  foreach v_role in array array[p_captain, p_penalty, p_free_kick, p_corner] loop
    if v_role is not null and not (v_role = any (p_starters)) then raise exception 'ESCALACAO_INVALIDA: capitão e cobradores precisam ser titulares'; end if;
  end loop;

  delete from craques.squad_players where club_id = c.id;
  for i in 1..11 loop
    if p_starters[i] is not null then insert into craques.squad_players (card_id, club_id, role, slot) values (p_starters[i], c.id, 'titular', i - 1); end if;
  end loop;
  for i in 1..coalesce(array_length(p_bench, 1), 0) loop
    insert into craques.squad_players (card_id, club_id, role, slot) values (p_bench[i], c.id, 'reserva', i - 1);
  end loop;
  update craques.clubs set formation_id = p_formation_id, captain_card_id = p_captain, penalty_taker_card_id = p_penalty,
                          free_kick_taker_card_id = p_free_kick, corner_taker_card_id = p_corner
   where id = c.id;
  perform craques._bump_mission(c.id, 'escalacao', 1);
  perform craques._evaluate_achievements(c.id);
  return craques.get_game_state_for(auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Pacotes (sorteio no servidor) e repetidas
-- ---------------------------------------------------------------------------
create or replace function craques._pick_player(p_rarity text, p_legend boolean, p_exclude text[]) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare v text;
begin
  select id into v from craques.players
   where category in ('atual', 'historico') and rarity = p_rarity and (category = 'historico') = p_legend and not (id = any (p_exclude))
   order by random() limit 1;
  if v is null then
    select id into v from craques.players where category in ('atual', 'historico') and rarity = p_rarity and not (id = any (p_exclude)) order by random() limit 1;
  end if;
  if v is null then
    select id into v from craques.players where category in ('atual', 'historico') order by random() limit 1;
  end if;
  return v;
end;
$$;

create or replace function craques.open_pack(p_reward_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  r craques.rewards;
  v_cards int; o1 numeric; o2 numeric; o3 numeric; v_guar text; v_legend numeric;
  v_picks text[] := '{}';
  v_sorted text[];
  v_rarity text;
  x numeric;
  v_pid text;
  v_new boolean;
  v_contents jsonb := '[]'::jsonb;
  v_best craques.players;
begin
  select * into r from craques.rewards where id = p_reward_id and club_id = c.id and opened_at is null for update;
  if not found then raise exception 'PACOTE_INEXISTENTE: pacote não encontrado'; end if;
  -- chances públicas — iguais a packs.ts/PACKS
  case r.pack_type
    when 'bronze' then v_cards := 3; o1 := 0.75; o2 := 0.22; o3 := 0.03; v_guar := 'comum'; v_legend := 0;
    when 'prata' then v_cards := 4; o1 := 0.5; o2 := 0.4; o3 := 0.09; v_guar := 'raro'; v_legend := 0.02;
    when 'ouro' then v_cards := 5; o1 := 0.25; o2 := 0.5; o3 := 0.2; v_guar := 'epico'; v_legend := 0.05;
    else v_cards := 5; o1 := 0; o2 := 0.45; o3 := 0.4; v_guar := 'lendario'; v_legend := 0.25;
  end case;
  for i in 1..v_cards loop
    x := random()::numeric;
    v_rarity := case when x < o1 then 'comum' when x < o1 + o2 then 'raro' when x < o1 + o2 + o3 then 'epico' else 'lendario' end;
    v_picks := v_picks || craques._pick_player(v_rarity, v_rarity in ('epico', 'lendario') and random() < v_legend, v_picks);
  end loop;
  if not exists (select 1 from craques.players p where p.id = any (v_picks) and craques._rarity_rank(p.rarity) >= craques._rarity_rank(v_guar)) then
    v_picks[v_cards] := craques._pick_player(v_guar, random() < v_legend, v_picks[1:v_cards - 1]);
  end if;
  select array_agg(p.id order by craques._rarity_rank(p.rarity), p.overall, ord) into v_sorted
    from unnest(v_picks) with ordinality u(pid, ord) join craques.players p on p.id = u.pid;

  foreach v_pid in array v_sorted loop
    v_new := not exists (select 1 from craques.album_entries where club_id = c.id and player_id = v_pid);
    if not exists (select 1 from craques.player_cards where club_id = c.id and player_id = v_pid)
       and (select count(*) from craques.player_cards where club_id = c.id) < 30 then
      insert into craques.player_cards (club_id, player_id, origin) values (c.id, v_pid, 'pacote');
      perform craques._album_add(c.id, v_pid, false);
    else
      perform craques._album_add(c.id, v_pid, true);
    end if;
    v_contents := v_contents || jsonb_build_object('playerId', v_pid, 'isNew', v_new);
  end loop;

  update craques.rewards set opened_at = now(), contents = v_contents where id = r.id;
  update craques.clubs set packs_opened = packs_opened + 1 where id = c.id;
  perform craques._bump_mission(c.id, 'pacotes', 1);
  select * into v_best from craques.players where id = v_sorted[cardinality(v_sorted)];
  perform craques._history(c.id, 'pacote', format('Abriu um pacote %s: destaque %s', initcap(r.pack_type), v_best.name), null, v_best.id);
  perform craques._evaluate_achievements(c.id);
  perform craques._audit(c.id, 'open_pack', jsonb_build_object('reward_id', r.id, 'contents', v_contents));
  return jsonb_build_object(
    'state', craques.get_game_state_for(auth.uid()),
    'opened', jsonb_build_object('id', r.id, 'type', r.pack_type, 'openedAt', now(), 'players', v_contents)
  );
end;
$$;

create or replace function craques.exchange_duplicate(p_player_id text, p_mode text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  a craques.album_entries;
  p craques.players;
  v_card uuid;
  v_coins int;
  v_xp int;
begin
  if p_mode not in ('moedas', 'evoluir') then raise exception 'VALOR_INVALIDO: modo inválido'; end if;
  select * into a from craques.album_entries where club_id = c.id and player_id = p_player_id for update;
  if not found or a.duplicates <= 0 then raise exception 'SEM_REPETIDAS: sem repetidas deste jogador'; end if;
  select * into p from craques.players where id = p_player_id;
  update craques.album_entries set duplicates = duplicates - 1 where club_id = c.id and player_id = p_player_id;
  if p_mode = 'moedas' then
    v_coins := case p.rarity when 'comum' then 150 when 'raro' then 400 when 'epico' then 1200 else 4000 end;
    perform craques._wallet_post(c.id, v_coins, 'repetida', 'Troca de repetida: ' || p.name);
    perform craques._history(c.id, 'colecao', format('Trocou a repetida de %s por %s moedas', p.name, v_coins), null, p.id);
  else
    select id into v_card from craques.player_cards where club_id = c.id and player_id = p_player_id;
    if v_card is null then raise exception 'CARTA_INEXISTENTE: tenha o jogador no elenco para evoluí-lo'; end if;
    v_xp := case p.rarity when 'comum' then 60 when 'raro' then 120 when 'epico' then 250 else 500 end;
    perform craques._give_card_xp(v_card, v_xp);
    perform craques._history(c.id, 'evolucao', format('Usou uma repetida para evoluir %s', p.name), v_card, p.id);
  end if;
  return craques.get_game_state_for(auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Missões, conquistas e coleções
-- ---------------------------------------------------------------------------
create or replace function craques.claim_mission(p_mission_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  m craques.missions;
  pm craques.player_missions;
begin
  perform craques._ensure_missions(c.id);
  select * into m from craques.missions where id = p_mission_id;
  select * into pm from craques.player_missions where club_id = c.id and mission_id = p_mission_id and day = craques._today_br() for update;
  if m.id is null or pm.club_id is null then raise exception 'MISSAO_INVALIDA: missão não encontrada'; end if;
  if pm.claimed_at is not null then raise exception 'RECOMPENSA_JA_RESGATADA: recompensa já resgatada'; end if;
  if pm.progress < m.target then raise exception 'MISSAO_NAO_CONCLUIDA: missão não concluída'; end if;
  update craques.player_missions set claimed_at = now() where club_id = c.id and mission_id = m.id and day = pm.day;
  perform craques._grant_reward(c.id, m.reward_coins, m.reward_pack, 'missao', 'Missão: ' || m.title);
  perform craques._history(c.id, 'missao', 'Missão concluída: ' || m.title);
  return craques.get_game_state_for(auth.uid());
end;
$$;

create or replace function craques.claim_achievement(p_achievement_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  a craques.achievements;
  ca craques.club_achievements;
begin
  select * into a from craques.achievements where id = p_achievement_id;
  select * into ca from craques.club_achievements where club_id = c.id and achievement_id = p_achievement_id for update;
  if a.id is null or ca.club_id is null then raise exception 'MISSAO_INVALIDA: conquista ainda não desbloqueada'; end if;
  if ca.claimed_at is not null then raise exception 'RECOMPENSA_JA_RESGATADA: recompensa já resgatada'; end if;
  update craques.club_achievements set claimed_at = now() where club_id = c.id and achievement_id = a.id;
  perform craques._grant_reward(c.id, a.reward_coins, a.reward_pack, 'conquista', 'Conquista: ' || a.title);
  perform craques._history(c.id, 'conquista', 'Conquista resgatada: ' || a.title);
  return craques.get_game_state_for(auth.uid());
end;
$$;

create or replace function craques.claim_collection(p_collection_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  col craques.collections;
begin
  select * into col from craques.collections where id = p_collection_id;
  if not found then raise exception 'MISSAO_INVALIDA: coleção não encontrada'; end if;
  if exists (select 1 from craques.club_collections where club_id = c.id and collection_id = col.id) then raise exception 'RECOMPENSA_JA_RESGATADA: recompensa já resgatada'; end if;
  if exists (select 1 from unnest(col.player_ids) pid where not exists (select 1 from craques.album_entries a where a.club_id = c.id and a.player_id = pid)) then
    raise exception 'COLECAO_INCOMPLETA: complete a coleção';
  end if;
  insert into craques.club_collections (club_id, collection_id) values (c.id, col.id);
  perform craques._grant_reward(c.id, col.reward_coins, col.reward_pack, 'colecao', 'Coleção completa: ' || col.title);
  perform craques._history(c.id, 'colecao', format('Coleção completa: %s!', col.title));
  return craques.get_game_state_for(auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Quiz Escolar — mesmas regras de src/domain/quiz/quiz.ts (QUIZ_RULES)
-- O gabarito nunca sai do servidor: quiz_next devolve a pergunta SEM a resposta.
-- ---------------------------------------------------------------------------
create or replace function craques._quiz_rule(p_level text, out rarity text, out attempts int, out prizes int, out unlock_from text)
language sql immutable set search_path = '' as $$
  select r.rarity, r.attempts, r.prizes, r.unlock_from from (values
    ('facil', 'comum', 10, 4, null::text),
    ('medio', 'raro', 8, 3, 'facil'),
    ('dificil', 'epico', 6, 2, 'medio'),
    ('desafio', 'lendario', 3, 1, 'dificil')
  ) r(lvl, rarity, attempts, prizes, unlock_from)
  join (select p_level as lvl) x using (lvl)
$$;

create or replace function craques._quiz_state(p_club uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'day', craques._today_br(),
    'levels', (select jsonb_object_agg(x.lvl, jsonb_build_object('attempts', x.attempts, 'correct', x.correct, 'prizes', x.prizes)) from (
                 select l.lvl, count(qa.id) attempts, count(qa.id) filter (where qa.correct) correct,
                        count(qa.id) filter (where qa.reward_player_id is not null) prizes
                   from unnest(array['facil', 'medio', 'dificil', 'desafio']) l(lvl)
                   left join craques.quiz_attempts qa on qa.club_id = p_club and qa.day = craques._today_br() and qa.level = l.lvl
                  group by l.lvl) x),
    'pending', (select jsonb_build_object('attemptId', qa.id, 'questionId', qa.question_id, 'askedAt', qa.asked_at)
                  from craques.quiz_attempts qa where qa.club_id = p_club and qa.answered_at is null),
    'recent', coalesce((select jsonb_agg(x.question_id) from (
                  select qa.question_id from craques.quiz_attempts qa where qa.club_id = p_club order by qa.asked_at desc limit 40) x), '[]'::jsonb),
    'totalAnswered', (select count(*) from craques.quiz_attempts qa where qa.club_id = p_club and qa.answered_at is not null),
    'totalCorrect', (select count(*) from craques.quiz_attempts qa where qa.club_id = p_club and qa.correct)
  )
$$;

create or replace function craques.quiz_next(p_subject text, p_level text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  r record;
  v_day date := craques._today_br();
  v_prev int;
  v_used int;
  q craques.quiz_questions;
  v_attempt uuid;
begin
  if p_level not in ('facil', 'medio', 'dificil', 'desafio') then raise exception 'VALOR_INVALIDO: nível inválido'; end if;
  if p_subject is not null and p_subject not in ('portugues', 'matematica', 'ciencias') then raise exception 'VALOR_INVALIDO: matéria inválida'; end if;
  select * into r from craques._quiz_rule(p_level);
  if r.unlock_from is not null then
    select count(*) into v_prev from craques.quiz_attempts where club_id = c.id and day = v_day and level = r.unlock_from and correct;
    if v_prev < 2 then raise exception 'QUIZ_BLOQUEADO: Acerte mais % pergunta(s) do nível anterior hoje para abrir este nível.', 2 - v_prev; end if;
  end if;
  select count(*) into v_used from craques.quiz_attempts where club_id = c.id and day = v_day and level = p_level;
  if v_used >= r.attempts then raise exception 'QUIZ_LIMITE: As perguntas deste nível acabaram por hoje. Volte amanhã!'; end if;

  -- pergunta anterior sem resposta conta como erro (não dá para "pular" a difícil)
  update craques.quiz_attempts set correct = false, answered_at = now() where club_id = c.id and answered_at is null;

  select * into q from craques.quiz_questions qq
   where qq.active and qq.level = p_level and (p_subject is null or qq.subject = p_subject)
     and qq.id not in (select qa.question_id from craques.quiz_attempts qa where qa.club_id = c.id order by qa.asked_at desc limit 40)
   order by random() limit 1;
  if q.id is null then
    select * into q from craques.quiz_questions qq where qq.active and qq.level = p_level and (p_subject is null or qq.subject = p_subject) order by random() limit 1;
  end if;
  if q.id is null then raise exception 'ERRO_SERVIDOR: sem perguntas cadastradas (rode o seed)'; end if;

  insert into craques.quiz_attempts (club_id, question_id, subject, level, day) values (c.id, q.id, q.subject, q.level, v_day) returning id into v_attempt;
  return jsonb_build_object(
    'state', craques.get_game_state_for(auth.uid()),
    'attempt_id', v_attempt,
    'question', jsonb_build_object('id', q.id, 'subject', q.subject, 'level', q.level, 'topic', q.topic, 'prompt', q.prompt, 'options', q.options)
  );
end;
$$;

create or replace function craques.quiz_answer(p_attempt_id uuid, p_choice int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(auth.uid());
  a craques.quiz_attempts;
  q craques.quiz_questions;
  r record;
  v_correct boolean;
  v_prizes int;
  v_win boolean;
  p craques.players;
  v_is_new boolean;
  v_dup boolean;
  v_card uuid;
  v_reward jsonb := null;
  v_level_label text;
  v_subject_label text;
begin
  if p_choice is null or p_choice not between 0 and 3 then raise exception 'VALOR_INVALIDO: resposta inválida'; end if;
  select * into a from craques.quiz_attempts where id = p_attempt_id and club_id = c.id for update;
  if not found or a.answered_at is not null then raise exception 'QUIZ_INVALIDO: Esta pergunta já foi respondida ou expirou. Peça uma nova!'; end if;
  if a.day <> craques._today_br() then
    update craques.quiz_attempts set correct = false, answered_at = now() where id = a.id;
    raise exception 'QUIZ_INVALIDO: Esta pergunta expirou. Peça uma nova!';
  end if;
  select * into q from craques.quiz_questions where id = a.question_id;
  select * into r from craques._quiz_rule(a.level);
  v_correct := p_choice = q.answer;
  select count(*) into v_prizes from craques.quiz_attempts where club_id = c.id and day = a.day and level = a.level and reward_player_id is not null;
  v_win := v_correct and v_prizes < r.prizes;

  if v_win then
    select * into p from craques.players pl
     where pl.category in ('atual', 'historico') and pl.rarity = r.rarity
       and not exists (select 1 from craques.album_entries ae where ae.club_id = c.id and ae.player_id = pl.id)
     order by random() limit 1;
    if p.id is null then
      select * into p from craques.players pl where pl.category in ('atual', 'historico') and pl.rarity = r.rarity order by random() limit 1;
    end if;
    v_is_new := not exists (select 1 from craques.album_entries where club_id = c.id and player_id = p.id);
    v_dup := exists (select 1 from craques.player_cards where club_id = c.id and player_id = p.id)
             or (select count(*) from craques.player_cards where club_id = c.id) >= 30;
    if not v_dup then
      insert into craques.player_cards (club_id, player_id, origin) values (c.id, p.id, 'quiz') returning id into v_card;
    end if;
    perform craques._album_add(c.id, p.id, v_dup);
    v_reward := jsonb_build_object('playerId', p.id, 'isNew', v_is_new, 'duplicate', v_dup);
    v_level_label := case a.level when 'facil' then 'Fácil' when 'medio' then 'Médio' when 'dificil' then 'Difícil' else 'Desafio' end;
    v_subject_label := case a.subject when 'portugues' then 'Português' when 'matematica' then 'Matemática' else 'Ciências' end;
    perform craques._history(c.id, 'quiz',
      format('Acertou uma pergunta %s de %s e ganhou %s (%s)%s', v_level_label, v_subject_label, p.name,
             case p.rarity when 'comum' then 'Comum' when 'raro' then 'Raro' when 'epico' then 'Épico' else 'Lendário' end,
             case when v_dup then ' — foi para as repetidas' else '' end),
      v_card, p.id);
  end if;

  update craques.quiz_attempts set choice = p_choice, correct = v_correct, answered_at = now(), reward_player_id = case when v_win then p.id end where id = a.id;
  if v_correct then perform craques._bump_mission(c.id, 'quiz', 1); end if;
  perform craques._evaluate_achievements(c.id);
  perform craques._audit(c.id, 'quiz_answer', jsonb_build_object('attempt_id', a.id, 'question_id', a.question_id, 'correct', v_correct, 'reward', v_reward));
  return jsonb_build_object(
    'state', craques.get_game_state_for(auth.uid()),
    'result', jsonb_build_object('correct', v_correct, 'correctIndex', q.answer, 'explanation', q.explanation, 'reward', v_reward,
                                 'prizeLimitReached', v_correct and not v_win)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Partidas (chamadas SOMENTE pelas Edge Functions com service_role)
-- ---------------------------------------------------------------------------
create or replace function craques.match_start(p_user uuid, p_opponent_key text, p_mode text, p_seed bigint, p_input jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(p_user);
  o craques.clubs;
  ab craques.matches;
  v_id uuid;
begin
  if p_mode not in ('auto', 'interativo') then raise exception 'PARTIDA_INVALIDA: modo inválido'; end if;
  select * into o from craques.clubs where ai_key = p_opponent_key and is_ai;
  if not found then raise exception 'PARTIDA_INVALIDA: adversário não encontrado'; end if;
  -- partida anterior não terminada = W.O. (derrota sem prêmio): evita "trocar de seed" até ganhar
  for ab in select * from craques.matches where club_id = c.id and status = 'em_andamento' for update loop
    update craques.matches set status = 'abandonada', goals_for = 0, goals_against = 3, outcome = 'derrota', coins = 0, mvp_name = 'W.O.', finished_at = now()
     where id = ab.id;
    update craques.clubs set played = played + 1, losses = losses + 1, goals_against = goals_against + 3 where id = c.id;
    perform craques._history(c.id, 'partida', 'Partida abandonada contra ' || (select name from craques.clubs where id = ab.opponent_club_id) || ' (W.O. 0 x 3)');
  end loop;
  insert into craques.matches (club_id, opponent_club_id, mode, difficulty, seed, input)
  values (c.id, o.id, p_mode, o.ai_difficulty, p_seed, p_input) returning id into v_id;
  perform craques._audit(c.id, 'match_start', jsonb_build_object('match_id', v_id, 'opponent', p_opponent_key));
  return jsonb_build_object(
    'match_id', v_id,
    'opponent', jsonb_build_object('id', o.ai_key, 'name', o.name, 'kit', to_jsonb(o.ai_kit), 'overall', o.ai_overall,
                                   'difficulty', o.ai_difficulty, 'formationId', o.formation_id, 'strategy', o.ai_strategy)
  );
end;
$$;

-- aplica o resultado REVALIDADO pela Edge Function (o servidor reexecutou o motor)
create or replace function craques.finish_match(p_user uuid, p_match_id uuid, p_result jsonb, p_decisions jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c craques.clubs := craques._club_of(p_user);
  m craques.matches;
  o craques.clubs;
  gf int; ga int;
  v_outcome text;
  v_coins int;
  v_xp int;
  v_line jsonb;
  v_pack text;
  v_level int; v_club_xp int;
  v_label text;
begin
  select * into m from craques.matches where id = p_match_id and club_id = c.id for update;
  if not found or m.status <> 'em_andamento' then raise exception 'PARTIDA_INVALIDA: esta partida não está em andamento'; end if;
  select * into o from craques.clubs where id = m.opponent_club_id;
  gf := (p_result ->> 'homeGoals')::int;
  ga := (p_result ->> 'awayGoals')::int;
  if gf is null or ga is null or gf < 0 or ga < 0 or gf > 30 or ga > 30 then raise exception 'PARTIDA_INVALIDA: placar inválido'; end if;
  v_outcome := case when gf > ga then 'vitoria' when gf = ga then 'empate' else 'derrota' end;
  -- prêmio — igual a economy.ts/MATCH_REWARDS + GOAL_BONUS (game.ts/matchCoins)
  v_coins := case m.difficulty
      when 'facil' then case v_outcome when 'vitoria' then 800 when 'empate' then 400 else 200 end
      when 'medio' then case v_outcome when 'vitoria' then 1200 when 'empate' then 600 else 300 end
      when 'dificil' then case v_outcome when 'vitoria' then 1800 when 'empate' then 900 else 400 end
      else case v_outcome when 'vitoria' then 2600 when 'empate' then 1300 else 500 end
    end + least(gf, 6) * 50;
  v_xp := case v_outcome when 'vitoria' then 40 when 'empate' then 25 else 15 end;

  update craques.matches set status = 'finalizada', goals_for = gf, goals_against = ga, outcome = v_outcome, coins = v_coins,
         mvp_name = p_result #>> '{mvp,name}', result = jsonb_build_object('stats', p_result -> 'stats', 'players', p_result -> 'players', 'mvp', p_result -> 'mvp'),
         decisions = coalesce(p_decisions, '[]'::jsonb), validated = true, finished_at = now()
   where id = m.id;
  insert into craques.match_events (match_id, minute, type, side, player_card, text)
  select m.id, least(90, greatest(0, (e ->> 'minute')::int)), e ->> 'type', e ->> 'side', e ->> 'playerId', e ->> 'text'
    from jsonb_array_elements(coalesce(p_result -> 'events', '[]'::jsonb)) e;

  update craques.clubs set played = played + 1,
         wins = wins + (v_outcome = 'vitoria')::int, draws = draws + (v_outcome = 'empate')::int, losses = losses + (v_outcome = 'derrota')::int,
         goals_for = goals_for + gf, goals_against = goals_against + ga
   where id = c.id;
  v_label := case v_outcome when 'vitoria' then 'Vitória' when 'empate' then 'Empate' else 'Derrota' end;
  perform craques._wallet_post(c.id, v_coins, 'partida', format('%s %sx%s contra %s', v_label, gf, ga, o.name), m.id::text);

  for v_line in select * from jsonb_array_elements(coalesce(p_result -> 'players', '[]'::jsonb)) loop
    if v_line ->> 'side' = 'home' and coalesce((v_line ->> 'minutes')::int, 0) > 0
       and exists (select 1 from craques.player_cards where id::text = v_line ->> 'cardId' and club_id = c.id) then
      perform craques._give_card_xp((v_line ->> 'cardId')::uuid, v_xp + coalesce((v_line ->> 'goals')::int, 0) * 10 + coalesce((v_line ->> 'assists')::int, 0) * 5);
    end if;
  end loop;

  select level, xp + v_xp into v_level, v_club_xp from craques.clubs where id = c.id;
  while v_club_xp >= v_level * 200 loop
    v_club_xp := v_club_xp - v_level * 200;
    v_level := v_level + 1;
  end loop;
  update craques.clubs set level = v_level, xp = v_club_xp where id = c.id;

  v_pack := case when v_outcome = 'vitoria' and m.difficulty = 'dificil' then 'bronze' when v_outcome = 'vitoria' and m.difficulty = 'lenda' then 'prata' end;
  if v_pack is not null then perform craques._add_pack(c.id, v_pack, 'Vitória sobre ' || o.name); end if;
  perform craques._bump_mission(c.id, 'partidas', 1);
  if v_outcome = 'vitoria' then perform craques._bump_mission(c.id, 'vitorias', 1); end if;
  perform craques._bump_mission(c.id, 'gols', gf);
  perform craques._history(c.id, 'partida', format('%s: %s %s x %s %s (+%s moedas)', v_label, c.name, gf, ga, o.name, v_coins));
  perform craques._evaluate_achievements(c.id);
  perform craques._audit(c.id, 'finish_match', jsonb_build_object('match_id', m.id, 'score', format('%s-%s', gf, ga), 'coins', v_coins));
  return jsonb_build_object('state', craques.get_game_state_for(p_user), 'coins', v_coins);
end;
$$;

-- ---------------------------------------------------------------------------
-- Responsável: PIN (bcrypt), consentimento e limite de uso
-- ---------------------------------------------------------------------------
create or replace function craques._guardian_view(pr craques.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'hasPin', pr.pin_hash is not null,
    'consentAt', pr.consent_at,
    'consentVersion', pr.consent_version,
    'dailyLimitMinutes', pr.daily_limit_minutes,
    'usedTodaySeconds', case when pr.usage_day = craques._today_br() then pr.usage_seconds else 0 end,
    'extraTodayMinutes', case when pr.usage_day = craques._today_br() then pr.usage_extra_minutes else 0 end
  )
$$;

create or replace function craques._my_profile() returns craques.profiles
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles;
begin
  if auth.uid() is null then raise exception 'NAO_AUTENTICADO: entre com a conta do responsável'; end if;
  insert into craques.profiles (id) values (auth.uid()) on conflict (id) do nothing;
  select * into pr from craques.profiles where id = auth.uid() for update;
  if pr.usage_day is distinct from craques._today_br() then
    update craques.profiles set usage_day = craques._today_br(), usage_seconds = 0, usage_extra_minutes = 0 where id = pr.id returning * into pr;
  end if;
  return pr;
end;
$$;

create or replace function craques._check_pin(pr craques.profiles, p_pin text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  if pr.pin_locked_until is not null and pr.pin_locked_until > now() then raise exception 'VALOR_INVALIDO: muitas tentativas, aguarde 5 minutos'; end if;
  ok := pr.pin_hash is not null and p_pin ~ '^\d{4,6}$' and extensions.crypt(p_pin, pr.pin_hash) = pr.pin_hash;
  if ok then
    update craques.profiles set pin_failed_count = 0, pin_locked_until = null where id = pr.id;
  else
    update craques.profiles
       set pin_failed_count = case when pin_failed_count + 1 >= 5 then 0 else pin_failed_count + 1 end,
           pin_locked_until = case when pin_failed_count + 1 >= 5 then now() + interval '5 minutes' else null end
     where id = pr.id;
  end if;
  return ok;
end;
$$;

create or replace function craques.guardian_get_settings() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  return craques._guardian_view(craques._my_profile());
end;
$$;

create or replace function craques.guardian_setup(p_pin text, p_consent_version text, p_daily_limit int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles := craques._my_profile();
begin
  if pr.pin_hash is not null then raise exception 'REQUISICAO_DUPLICADA: o PIN já foi criado — use trocar PIN'; end if;
  if p_pin !~ '^\d{4,6}$' then raise exception 'VALOR_INVALIDO: o PIN precisa ter de 4 a 6 números'; end if;
  if p_daily_limit not between 0 and 600 then raise exception 'VALOR_INVALIDO: limite inválido'; end if;
  update craques.profiles set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), consent_version = p_consent_version,
         consent_at = now(), daily_limit_minutes = p_daily_limit, updated_at = now()
   where id = pr.id;
  perform craques._audit(null, 'guardian_setup', jsonb_build_object('consent_version', p_consent_version, 'daily_limit', p_daily_limit));
  return craques.guardian_get_settings();
end;
$$;

create or replace function craques.guardian_verify_pin(p_pin text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  return craques._check_pin(craques._my_profile(), p_pin);
end;
$$;

create or replace function craques.guardian_change_pin(p_old_pin text, p_new_pin text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles := craques._my_profile();
begin
  if p_new_pin !~ '^\d{4,6}$' then raise exception 'VALOR_INVALIDO: o PIN precisa ter de 4 a 6 números'; end if;
  if not craques._check_pin(pr, p_old_pin) then return false; end if;
  update craques.profiles set pin_hash = extensions.crypt(p_new_pin, extensions.gen_salt('bf', 8)), updated_at = now() where id = pr.id;
  perform craques._audit(null, 'guardian_change_pin');
  return true;
end;
$$;

-- alterar limites exige o PIN (a criança não consegue mudar chamando a API).
-- PIN errado devolve NULL em vez de erro: um erro desfaria a contagem de tentativas (e o bloqueio).
create or replace function craques.guardian_set_limit(p_pin text, p_minutes int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles := craques._my_profile();
begin
  if p_minutes is null or p_minutes not between 0 and 600 then raise exception 'VALOR_INVALIDO: limite inválido'; end if;
  if not craques._check_pin(pr, p_pin) then return null; end if;
  if p_minutes not between 0 and 600 then raise exception 'VALOR_INVALIDO: limite inválido'; end if;
  update craques.profiles set daily_limit_minutes = p_minutes, updated_at = now() where id = pr.id;
  perform craques._audit(null, 'guardian_set_limit', jsonb_build_object('minutes', p_minutes));
  return craques.guardian_get_settings();
end;
$$;

create or replace function craques.guardian_extend_today(p_pin text, p_minutes int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles := craques._my_profile();
begin
  if p_minutes is null or p_minutes not between 1 and 240 then raise exception 'VALOR_INVALIDO: minutos inválidos'; end if;
  if not craques._check_pin(pr, p_pin) then return null; end if;
  if p_minutes not between 1 and 240 then raise exception 'VALOR_INVALIDO: minutos inválidos'; end if;
  update craques.profiles set usage_extra_minutes = least(600, usage_extra_minutes + p_minutes) where id = pr.id;
  perform craques._audit(null, 'guardian_extend_today', jsonb_build_object('minutes', p_minutes));
  return craques.guardian_get_settings();
end;
$$;

create or replace function craques.guardian_add_usage(p_seconds int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare pr craques.profiles := craques._my_profile();
begin
  update craques.profiles set usage_seconds = usage_seconds + greatest(0, least(120, coalesce(p_seconds, 0))) where id = pr.id;
  return craques.guardian_get_settings();
end;
$$;

-- ---------------------------------------------------------------------------
-- LGPD: exportar e apagar os dados
-- ---------------------------------------------------------------------------
create or replace function craques.export_my_data() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  pr craques.profiles := craques._my_profile();
  v_club uuid := craques.my_club_id();
begin
  return jsonb_build_object(
    'exportadoEm', now(),
    'responsavel', jsonb_build_object('id', pr.id, 'email', (select email from auth.users where id = pr.id), 'consentimento', pr.consent_at,
                                      'versaoTermo', pr.consent_version, 'limiteDiarioMinutos', pr.daily_limit_minutes),
    'jogo', craques.get_game_state_for(pr.id),
    'transacoes', coalesce((select jsonb_agg(to_jsonb(t) order by t.seq) from craques.transactions t where t.club_id = v_club), '[]'::jsonb),
    'transferencias', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from craques.transfers t where t.club_id = v_club), '[]'::jsonb),
    'partidas', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'inicio', m.started_at, 'status', m.status, 'placar', format('%s-%s', m.goals_for, m.goals_against)) order by m.started_at)
                            from craques.matches m where m.club_id = v_club), '[]'::jsonb)
  );
end;
$$;

create or replace function craques.delete_my_data() returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'NAO_AUTENTICADO: entre com a conta do responsável'; end if;
  perform set_config('craques.erasure', 'on', true);
  delete from craques.audit_log where actor = v_user or club_id = craques.my_club_id();
  delete from craques.clubs where owner_id = v_user;   -- cascata: cartas, carteira, ledger, partidas…
  delete from craques.profiles where id = v_user;
  -- Remove o login só se ele foi criado pelo cadastro do jogo. Contas de outros sistemas
  -- do mesmo projeto ficam intactas (apagamos apenas os dados do jogo).
  if exists (select 1 from auth.users u where u.id = v_user and u.raw_user_meta_data ->> 'app' = 'craques-fc') then
    begin
      delete from auth.users where id = v_user;
    exception when others then
      perform craques._audit(null, 'lgpd_login_mantido', jsonb_build_object('motivo', sqlerrm));
    end;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissões de execução
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema craques from public, anon, authenticated;

grant execute on function
  craques.get_game_state(),
  craques.create_club(text, text, text, text, text, text, text, text),
  craques.market_buy(text, uuid),
  craques.market_sell(uuid, uuid),
  craques.save_lineup(text, uuid[], uuid[], uuid, uuid, uuid, uuid),
  craques.open_pack(uuid),
  craques.exchange_duplicate(text, text),
  craques.claim_mission(text),
  craques.claim_achievement(text),
  craques.claim_collection(text),
  craques.quiz_next(text, text),
  craques.quiz_answer(uuid, int),
  craques.guardian_get_settings(),
  craques.guardian_setup(text, text, int),
  craques.guardian_verify_pin(text),
  craques.guardian_change_pin(text, text),
  craques.guardian_set_limit(text, int),
  craques.guardian_extend_today(text, int),
  craques.guardian_add_usage(int),
  craques.export_my_data(),
  craques.delete_my_data(),
  craques.my_club_id()
to authenticated;

-- somente as Edge Functions (service_role) iniciam/finalizam partidas
grant execute on function craques.get_game_state_for(uuid), craques.match_start(uuid, text, text, bigint, jsonb), craques.finish_match(uuid, uuid, jsonb, jsonb) to service_role;
