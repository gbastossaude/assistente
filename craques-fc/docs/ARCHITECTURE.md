# Arquitetura

## Visão geral

```
┌──────────── App (React + Vite + PWA) ────────────┐
│ telas → store (GameProvider.run) → GameBackend    │
│                                     │             │
│                              LocalBackend         │
│                       regras de src/domain        │
│                       salvas no localStorage      │
└───────────────────────────────────────────────────┘
```

Não há servidor: o app é um site estático (Netlify) que, instalado na tela inicial, funciona
como um app e também sem internet.

* **Uma fonte de regras.** `src/domain` é TypeScript puro, sem dependências do navegador. O
  mesmo código roda no app e nos testes.
* **Contrato único `GameBackend`** (`src/services/backend.ts`). As telas só falam com ele;
  um servidor poderia voltar a ser ligado no futuro sem mudar as telas.
* **Erros com código estável** (`SALDO_INSUFICIENTE`, `QUIZ_BLOQUEADO`…) e mensagens amigáveis.
* **Responsável** (`src/services/guardian.ts`): PIN da área dos pais, consentimento e limite
  diário de uso, salvos no aparelho.

## Fluxo de uma compra

1. A tela gera um `requestId` e chama `backend.buy(playerId, requestId)`.
2. `src/domain/game.ts` confere se a requisição é repetida, se o jogador existe e está à venda,
   se já está no elenco, se o elenco está cheio e se há saldo.
3. Cria a carta e lança o débito no **ledger** encadeado por hash.
4. O novo estado é salvo no `localStorage` e devolvido para a tela.

## Fluxo de uma partida

1. `startMatch` monta os dois times, sorteia o seed e guarda a partida em andamento.
2. O app simula ao vivo. No modo interativo, as decisões do jogador são registradas:
   estratégia, formação e substituições.
3. `finishMatch` reexecuta a partida com o seed e as decisões e aplica prêmio, XP, missões e
   conquistas. Uma partida abandonada conta W.O. quando outra começa.

O motor (`src/domain/match/engine.ts`) é determinístico (RNG mulberry32): o mesmo seed com
as mesmas decisões dá sempre o mesmo resultado.

## Quiz Escolar

* As perguntas e o gabarito ficam em `src/domain/quiz/bank.ts`, carregado sob demanda.
* Cada pergunta vale uma única vez, e há limites diários de perguntas e prêmios.
* Como tudo roda no aparelho, o gabarito pode ser visto com as ferramentas do navegador.

## PWA

* `vite-plugin-pwa`: manifesto pt-BR, ícones próprios (192, 512 e maskable), splash e
  service worker com precache dos arquivos do build.
* O app não chama nenhuma API externa (CSP `connect-src 'self'`).
* Atualização automática (`autoUpdate`) e autosave a cada ação.
