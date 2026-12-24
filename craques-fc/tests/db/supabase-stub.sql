-- Simula o mínimo do Supabase para testar as migrations num Postgres comum.
-- NÃO é aplicado no Supabase real (lá estes objetos já existem).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema if not exists extensions;
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

-- "Sistema vizinho" no mesmo projeto (como num Supabase compartilhado): tabelas em public com
-- nomes iguais aos do jogo e um gatilho em auth.users com o mesmo nome que o jogo usava.
-- Os testes conferem que as migrations do jogo não alteram nada disso.
create table if not exists public.transactions (id serial primary key, descricao text);
insert into public.transactions (descricao) values ('lançamento do vizinho');
create table if not exists public.perfis (id uuid primary key references auth.users (id) on delete cascade, status text default 'pendente');
grant select on public.transactions to authenticated;
create or replace function public.ao_criar_usuario() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.ao_criar_usuario();
