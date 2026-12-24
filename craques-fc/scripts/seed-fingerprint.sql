-- Impressão digital do conteúdo do seed: rode no banco de testes e no Supabase e compare.
-- Se todas as linhas baterem, o conteúdo das tabelas é idêntico.
select 'players' t, count(*) n, md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) h
  from (select id, name, nationality, club, league, region, position, age, overall, potential, velocidade, finalizacao, passe, drible, defesa, fisico, rarity, market_value, category, source, look from craques.players) x
union all select 'clubs_ai', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.ai_key))
  from (select ai_key, name, short_name, primary_color, secondary_color, formation_id, ai_difficulty, ai_overall, ai_kit, ai_strategy, ai_snapshot from craques.clubs where is_ai) x
union all select 'quiz_questions', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, subject, level, topic, prompt, options, answer, explanation from craques.quiz_questions) x
union all select 'collections', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, title, player_ids, reward_coins, reward_pack from craques.collections) x
union all select 'formations', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, name, slots, style from craques.formations) x
union all select 'missions', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, title, metric, target, reward_coins, reward_pack, icon, sort from craques.missions) x
union all select 'achievements', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, title, description, icon, reward_coins, reward_pack from craques.achievements) x
union all select 'competitions', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.id)) from (select id, name, type from craques.competitions) x
union all select 'game_config', count(*), md5(string_agg(to_jsonb(x)::text, '|' order by x.key)) from (select key, value from craques.game_config) x
union all select 'functions', count(*), md5(string_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' || md5(pg_get_functiondef(p.oid)), '|' order by p.proname, pg_get_function_identity_arguments(p.oid)))
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'craques'
union all select 'tables', count(*), md5(string_agg(table_name || '.' || column_name || ':' || data_type || ':' || coalesce(column_default, ''), '|' order by table_name, ordinal_position))
  from information_schema.columns where table_schema = 'craques'
order by 1;
