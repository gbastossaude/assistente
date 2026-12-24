# Modelo de dados (Supabase / Postgres)

Todas as tabelas e funções ficam no schema **`craques`**, isolado de outros sistemas do mesmo
projeto Supabase. O app usa `db: { schema: 'craques' }`, e o schema precisa constar em
*Data API → Exposed schemas*. O jogo não cria gatilho em `auth.users`: o perfil é criado sob
demanda (`create_club`).

Migrations em `supabase/migrations/`:
* `0001_schema`: tabelas, restrições e índices;
* `0002_security`: RLS, privilégios, gatilhos de imutabilidade;
* `0003_game_functions`: regras do jogo em funções RPC.

## Catálogo (somente leitura para usuários logados)

| Tabela | Conteúdo |
|---|---|
| `players` | jogadores (`category`: atual, historico ou academia; `source`: demo, csv ou api). Um CHECK garante que a raridade corresponde ao overall |
| `formations` | 4-3-3, 4-4-2, 3-5-2, 4-2-3-1, 5-3-2 e 4-1-2-1-2 (posições e estilo) |
| `missions`, `achievements`, `collections` | missões diárias, conquistas e coleções do álbum |
| `competitions` | modos de campeonato. `is_fictional` é obrigatório na v1 |
| `quiz_questions` | perguntas **com gabarito**. Sem nenhuma leitura pelo app |
| `game_config` | escalação inicial da academia. Sem leitura pelo app |

## Dados do jogador

| Tabela | Destaques |
|---|---|
| `profiles` | conta do **responsável**: hash bcrypt do PIN, consentimento (versão e data), limite diário. Sem leitura direta |
| `clubs` | clube do usuário **ou** adversário da IA (`is_ai`, `ai_snapshot`). CHECK `played = wins + draws + losses` |
| `player_cards` | cartas. `unique(club_id, player_id)` impede jogador repetido no elenco |
| `squad_players` | titulares (posições 0–10) e reservas (0–6), com posição única |
| `wallets` | saldo com `balance >= 0` e `last_seq`. Só muda via `_wallet_post` (gatilho) |
| `transactions` | **ledger imutável** (`unique(club_id, seq)`). UPDATE e DELETE bloqueados, exceto na exclusão LGPD |
| `transfers` | compras e vendas, com `unique(club_id, request_id)` para idempotência |
| `matches`, `match_events` | seed, entrada do motor, decisões, resultado validado. Uma partida em andamento por clube |
| `rewards` | pacotes ganhos e abertos (conteúdo sorteado no servidor) |
| `album_entries` | figurinhas e repetidas (`duplicates < total`) |
| `player_missions`, `club_achievements`, `club_collections` | progresso e resgates |
| `quiz_attempts` | cada pergunta feita: dia, nível, resposta, acerto e prêmio. Uma em aberto por clube |
| `history_events`, `audit_log` | histórico do jogo e auditoria imutável |
| `standings`, `training_sessions`, `stadiums` | base para as próximas fases |

## Funções RPC (usuário logado)

`get_game_state`, `create_club`, `market_buy`, `market_sell`, `save_lineup`, `open_pack`,
`exchange_duplicate`, `claim_mission`, `claim_achievement`, `claim_collection`, `quiz_next`,
`quiz_answer`, `guardian_*` (PIN, limite, uso), `export_my_data`, `delete_my_data`.

## Somente o servidor (service_role, usadas pelas Edge Functions)

`get_game_state_for`, `match_start`, `finish_match`.

## Seed

`supabase/seed.sql` é gerado por `npm run seed:sql` a partir do mesmo código do app. É
idempotente (upsert) e contém:
* 422 jogadores fictícios;
* 32 clubes da IA;
* missões, conquistas e 33 coleções;
* competições fictícias;
* 96 perguntas do quiz.
