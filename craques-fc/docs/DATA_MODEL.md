# Modelo de dados (armazenamento local)

O jogo não tem banco de dados nem servidor. Tudo fica no `localStorage` do navegador, com o
prefixo `craques-fc:v1:` (`src/services/storage.ts`).

| Chave | Conteúdo |
|---|---|
| `state` | `GameState` completo (`src/domain/types.ts`): clube, cartas, escalação, carteira e ledger, álbum, missões, conquistas, coleções, partidas, quiz e histórico |
| `pending-match` | partida em andamento (seed, times e modo). Uma partida abandonada vira W.O. ao começar outra |
| `guardian` | hash e sal do PIN, tentativas erradas, consentimento (versão e data), limite diário e uso do dia |

## Regras de consistência

* **Saldo:** só muda por lançamentos no ledger (`src/domain/ledger.ts`). Cada lançamento guarda
  o hash do anterior; a cadeia é conferida a cada carregamento e uma alteração externa gera aviso.
* **Saldo nunca negativo**, jogador não se repete no elenco e cada `requestId` só vale uma vez
  (`src/domain/game.ts`).
* **Partidas:** o motor é determinístico (seed + decisões → resultado).
* **Versão do formato:** `GameState.schemaVersion` (hoje 1). Se o formato mudar, será preciso migrar os dados salvos.

## Catálogo

O catálogo fica no código (`src/domain/catalog/`): 422 jogadores fictícios (atuais, históricos e
academia), 32 adversários, 33 coleções, missões, conquistas, formações e 96 perguntas do quiz.
