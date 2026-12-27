# Modelo de dados (armazenamento local)

O jogo não tem banco de dados nem servidor. Tudo fica no `localStorage` do navegador, com o
prefixo `craques-fc:v1:` (`src/services/storage.ts`).

| Chave | Conteúdo |
|---|---|
| `state` | `GameState` completo (`src/domain/types.ts`): clube, cartas, escalação, carteira e ledger, álbum, missões, conquistas, coleções, partidas, quiz e histórico |
| `pending-match` | partida em andamento (seed, times e modo). Uma partida abandonada vira W.O. ao começar outra |
| `pending-champ` | jogos de campeonato em andamento, um por competição. Sair no meio não vira W.O.: o mesmo jogo recomeça |
| `guardian` | hash e sal do PIN, tentativas erradas, consentimento (versão e data), limite diário, uso do dia e `quizAlwaysOpen` |

## Progresso em arquivo

`src/services/backup.ts` cria um JSON com `app`, `version`, `savedAt`, `checksum` e o `GameState`. O PIN
não vai junto. Ao restaurar, o formato, o checksum e o ledger são conferidos. O checksum detecta arquivo
cortado ou editado por engano; não é uma proteção contra fraude.

## Regras de consistência

* **Saldo:** só muda por lançamentos no ledger (`src/domain/ledger.ts`). Cada lançamento guarda
  o hash do anterior; a cadeia é conferida a cada carregamento e uma alteração externa gera aviso.
* **Saldo nunca negativo**, jogador não se repete no elenco e cada `requestId` só vale uma vez
  (`src/domain/game.ts`).
* **Partidas:** o motor é determinístico (seed + decisões → resultado).
* **Versão do formato:** `GameState.schemaVersion` (hoje 1). Se o formato mudar, será preciso migrar os dados salvos.

## Catálogo

O catálogo fica no código (`src/domain/catalog/`):
* 422 jogadores fictícios (atuais, lendas e academia), selo DEMO, em `demo-catalog.ts`;
* 135 jogadores reais, selo REAL, em `real-catalog.ts`: 65 em atividade ("Estrelas do Mundo",
  à venda no mercado) e 70 lendas ("Lendas Reais", também à venda). Só o nome é
  real; overall e atributos são estimativas, e a idade dos atuais é aproximada (2026 menos o
  ano de nascimento). Os reais vêm depois dos fictícios, para não mudar a numeração do álbum;
* 519 jogadores reais em `world-stars.ts`: 245 atuais ("Craques da Europa", "Craques das
  Américas", "Craques da África e da Ásia", à venda) e 119 lendas ("Lendas do Mundo")
  e 155 ídolos ("Ídolos do Futebol"). Todos os reais estão à venda (`isForSale`); as lendas
  fictícias, só em prêmios. `FAMOUS_IDS` define o destaque "Craques famosos" do Mercado;
* aparência dos reais em `real-looks.ts`: definida à mão para todos os craques, lendas, o Flamengo
  e os mais conhecidos dos outros clubes; os demais têm um desenho neutro. Sem fotos;
* 301 jogadores de clubes (selo REAL, à venda no mercado): Flamengo em `real-catalog.ts` e os
  outros 19 clubes da Série A e 13 da Libertadores em `club-squads.ts`, todos como elenco de
  referência 2025/26 (só os mais conhecidos; pode ter mudado);
* 32 adversários (fictícios), uma coleção por clube (Série A, Libertadores e fictícios), mais
  Lendas Fictícias, Estrelas do Mundo e Lendas Reais; missões, conquistas, formações e 480
  perguntas do quiz.

`GameState.penalty` guarda a disputa de pênaltis em andamento (seed, times e cobranças) e os
contadores do dia.

Campos opcionais (ausentes em saves antigos): `training` (treinos do dia), `championships` (última edição
de cada campeonato), `trophies` (taças) e `cards[].training` (pontos de treino por atributo).
