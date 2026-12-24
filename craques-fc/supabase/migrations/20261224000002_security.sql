-- =============================================================================
-- CRAQUES FC — 0002 · Segurança: RLS, privilégios, imutabilidade e auditoria
--
-- Princípio: o navegador SÓ LÊ os próprios dados. Nenhuma tabela aceita
-- INSERT/UPDATE/DELETE vindos do app; toda escrita passa por funções
-- SECURITY DEFINER (0003) que validam as regras dentro de uma transação.
-- =============================================================================

-- Perfil criado automaticamente quando o responsável se cadastra
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, consent_version, consent_at)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'consent_version', ''),
    case when new.raw_user_meta_data ? 'consent_version' then now() else null end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Livro-razão imutável: bloqueia UPDATE/DELETE para qualquer papel
create or replace function public.forbid_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'LEDGER_IMUTAVEL: registros de % não podem ser alterados ou apagados', tg_table_name;
end;
$$;

create trigger transactions_immutable
  before update on public.transactions
  for each row execute function public.forbid_mutation();

-- DELETE só é permitido pela cascata da exclusão de conta (LGPD), sinalizada pela função delete_my_data
create or replace function public.forbid_delete_unless_erasure()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(current_setting('craques.erasure', true), '') <> 'on' then
    raise exception 'LEDGER_IMUTAVEL: registros de % não podem ser apagados', tg_table_name;
  end if;
  return old;
end;
$$;

create trigger transactions_no_delete
  before delete on public.transactions
  for each row execute function public.forbid_delete_unless_erasure();

create trigger audit_log_immutable
  before update on public.audit_log
  for each row execute function public.forbid_mutation();

-- O saldo da carteira só muda junto com um lançamento no ledger (ver wallet_post)
create or replace function public.guard_wallet_balance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.balance <> old.balance and coalesce(current_setting('craques.wallet_post', true), '') <> 'on' then
    raise exception 'LEDGER_IMUTAVEL: saldo só pode mudar por lançamento no livro-razão';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger wallets_guard
  before update on public.wallets
  for each row execute function public.guard_wallet_balance();

-- Clube do usuário logado
create or replace function public.my_club_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.clubs where owner_id = auth.uid() and not is_ai
$$;

-- ---------------------------------------------------------------------------
-- RLS em TODAS as tabelas
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'formations','players','missions','achievements','collections','competitions','game_config',
    'profiles','clubs','stadiums','player_cards','squad_players','wallets','transactions','transfers',
    'matches','match_events','standings','player_missions','rewards','album_entries','club_collections',
    'club_achievements','training_sessions','history_events','audit_log','quiz_questions','quiz_attempts'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Privilégios: app (anon/authenticated) não escreve em nenhuma tabela
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Catálogos: leitura para usuários logados
grant select on public.formations, public.players, public.missions, public.achievements, public.collections, public.competitions to authenticated;
create policy catalog_read on public.formations for select to authenticated using (true);
create policy catalog_read on public.players for select to authenticated using (true);
create policy catalog_read on public.missions for select to authenticated using (true);
create policy catalog_read on public.achievements for select to authenticated using (true);
create policy catalog_read on public.collections for select to authenticated using (true);
create policy catalog_read on public.competitions for select to authenticated using (true);

-- profiles: SEM leitura direta (contém hash do PIN). Use guardian_get_settings().

-- Clubes: o próprio + adversários do jogo (sem colunas sensíveis)
grant select on public.clubs to authenticated;
create policy clubs_read on public.clubs for select to authenticated using (owner_id = auth.uid() or is_ai);

-- Dados do clube: somente o dono lê
do $$
declare t text;
begin
  foreach t in array array[
    'stadiums','player_cards','squad_players','wallets','transactions','transfers','matches',
    'player_missions','rewards','album_entries','club_collections','club_achievements',
    'training_sessions','history_events','standings','quiz_attempts'
  ] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy owner_read on public.%I for select to authenticated using (club_id = public.my_club_id())', t);
  end loop;
end $$;

grant select on public.match_events to authenticated;
create policy owner_read on public.match_events for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and m.club_id = public.my_club_id()));

-- audit_log, game_config e quiz_questions (gabarito): sem acesso pelo app
