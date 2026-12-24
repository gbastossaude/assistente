#!/usr/bin/env bash
# Sobe um PostgreSQL temporário, aplica stub do Supabase + migrations + seed e roda os testes de banco.
#   npm run test:db            (usa DATABASE_URL se já existir)
# Requer PostgreSQL 15+ instalado (initdb/pg_ctl). Nada é enviado a servidores externos.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${DATABASE_URL:-}" ]; then
  PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
  [ -x "$PGBIN/initdb" ] || { echo "PostgreSQL não encontrado (defina PGBIN ou DATABASE_URL)"; exit 1; }
  DIR="$(mktemp -d /var/tmp/craques-pg.XXXXXX)"
  RUN=""
  if [ "$(id -u)" = "0" ]; then chown postgres "$DIR"; RUN="runuser -u postgres --"; fi
  $RUN "$PGBIN/initdb" -D "$DIR/data" -A trust -U postgres >/dev/null
  PORT="${PGPORT_TEST:-55433}"
  $RUN "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
  trap '$RUN "$PGBIN/pg_ctl" -D "$DIR/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$DIR"' EXIT
  export DATABASE_URL="postgresql://postgres@/postgres?host=$DIR&port=$PORT"
  export PGHOST="$DIR" PGPORT="$PORT" PGUSER=postgres
fi

PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c 'drop database if exists craques_test' -c 'create database craques_test' >/dev/null
TEST_URL="${DATABASE_URL/\/postgres\?/\/craques_test?}"
for f in tests/db/supabase-stub.sql supabase/migrations/*.sql supabase/seed.sql; do
  PGOPTIONS='-c client_min_messages=warning' psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$f" >/dev/null
done
echo "migrations + seed aplicados"
if [ -n "${FINGERPRINT_OUT:-}" ]; then
  # impressão digital para comparar com o banco publicado (ver scripts/seed-fingerprint.sql)
  psql "$TEST_URL" -At -F ' ' -f scripts/seed-fingerprint.sql > "$FINGERPRINT_OUT"
  [ -n "${FINGERPRINT_ONLY:-}" ] && exit 0
fi

DENO_BIN="${DENO_BIN:-$(command -v deno || true)}"
if [ -n "$DENO_BIN" ]; then
  echo "== Edge Functions (Deno) contra o banco de teste"
  (cd supabase/functions && DATABASE_URL="$TEST_URL" "$DENO_BIN" test -A --no-check=remote _shared/)
else
  echo "(Deno não encontrado: testes das Edge Functions pulados — defina DENO_BIN para rodá-los)"
fi
echo "== Funções SQL"
DATABASE_URL="$TEST_URL" node --test --test-concurrency=1 --test-reporter=spec tests/db/*.test.mjs
