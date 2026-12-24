# Arquitetura

## Visão geral

```
┌──────────── App (React + Vite + PWA) ────────────┐
│ telas → store (GameProvider.run) → GameBackend    │
│                                   │               │
│        ┌──────────────────────────┴─────────┐     │
│   LocalBackend (demo)            SupabaseBackend  │
│   regras de src/domain           RPC + Edge Fn    │
│   salvas no localStorage                          │
└───────────────────────────────────────┬───────────┘
                                        │ JWT do responsável (chave anon)
                ┌───────────────────────┴───────────────────────┐
                │ Supabase                                      │
                │  Postgres: RLS + funções SECURITY DEFINER     │
                │  (compra, venda, pacotes, missões, quiz…)     │
                │  Edge Functions (service_role):               │
                │   start-match / finish-match → src/domain     │
                └───────────────────────────────────────────────┘
```

* **Uma fonte de regras.** `src/domain` é TypeScript puro, sem dependências do navegador.
  O mesmo código roda:
  * no app, no modo demonstração;
  * nos testes;
  * nas Edge Functions (Deno), via cópia gerada por `npm run sync:edge`. A checagem
    `npm run check:edge`, incluída em `npm run test:all`, falha se a cópia estiver desatualizada.
  * As regras transacionais (saldo, cartas, pacotes, quiz) são reescritas em PL/pgSQL nas
    funções RPC, com os **mesmos números e códigos de erro**. Testes de paridade comparam
    os dois lados: preço de venda, regras do quiz, missões e conquistas.
* **Contrato único `GameBackend`** (`src/services/backend.ts`). As telas não sabem se estão
  online ou no modo demonstração.
* **Erros com código estável** (`SALDO_INSUFICIENTE`, `QUIZ_BLOQUEADO`…). O servidor lança
  `"CODIGO: mensagem"` e o app converte em mensagem amigável.

## Fluxo de uma compra (online)

1. A tela gera um `requestId` (UUID) e chama `market_buy(p_player_id, p_request_id)`.
2. A função trava o clube (`for update`) e confere:
   * se a requisição é repetida;
   * se o jogador existe e está à venda;
   * se o jogador já está no elenco;
   * se o elenco está cheio.
3. Cria a carta e lança o débito no **ledger** (`_wallet_post`). Essa é a única forma de
   mudar o saldo: um gatilho bloqueia qualquer outra.
4. Grava a transferência (`unique(club_id, request_id)` garante idempotência), registra no
   histórico e na auditoria, e devolve o estado completo.

## Fluxo de uma partida (online)

1. `start-match` (Edge Function):
   * monta o time da casa **a partir do banco**;
   * pega o snapshot do adversário (`clubs.ai_snapshot`);
   * sorteia o **seed no servidor**;
   * grava a partida (`match_start`). Uma partida anterior não terminada vira **W.O.**
2. O app simula ao vivo com o mesmo motor (seed + snapshots). No modo interativo, as
   decisões do jogador são registradas: estratégia, formação e substituições.
3. `finish-match` reexecuta **a partida inteira** com o seed guardado e as decisões
   enviadas. O placar nunca vem do aparelho. Em seguida aplica prêmio, XP, missões e
   conquistas (`finish_match`).

O motor (`src/domain/match/engine.ts`) é determinístico (RNG mulberry32): o mesmo seed com
as mesmas decisões dá sempre o mesmo resultado.

## Quiz Escolar

* `quiz_next` sorteia a pergunta no servidor e devolve **sem o gabarito**.
* `quiz_answer` confere uma única vez por tentativa e entrega a carta da raridade do nível.
* O gabarito está na tabela `quiz_questions`, que não tem nenhuma política de leitura
  para o app.
* No build online, o arquivo `src/domain/quiz/bank.ts` é removido do bundle. No modo
  demonstração, ele é carregado sob demanda.

## PWA

* `vite-plugin-pwa`: manifesto pt-BR, ícones próprios (192, 512 e maskable), splash e
  service worker com precache dos arquivos do build.
* Sem cache de chamadas à API: dados do jogo nunca ficam em cache do service worker.
* Atualização automática (`autoUpdate`) e autosave a cada ação.
