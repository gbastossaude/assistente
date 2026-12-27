# Relatório de testes

Execução em 24/12/2026, em contêiner Linux:
* Node 22.24;
* Chromium com perfil de celular Pixel 7.

O jogo agora roda só no aparelho. As suítes do Supabase (funções SQL, RLS e Edge Functions)
foram retiradas junto com o modo online.

| Suíte | Comando | Resultado |
|---|---|---|
| Tipos (TypeScript estrito) | `npm run typecheck` | ✅ sem erros |
| Unitários + componentes (Vitest) | `npm test` | ✅ **87/87** |
| Ponta a ponta no navegador (Playwright) | `npm run test:e2e` | ✅ **18/18** |
| Build de produção + PWA | `npm run build` | ✅ service worker e manifesto gerados |

## O que está coberto

**Cadastro**
* Onboarding do responsável (PIN e consentimento) e fundação do clube.
* Autosave ao recarregar.

**Catálogo**
* Fictícios com selo DEMO e reais com selo REAL; raridade sempre coerente com o overall.
* Jogadores reais: nenhum clube real, overall igual à estimativa da tabela, todos à venda no
  mercado (lendas fictícias, só em prêmios), coleções separadas. Os fictícios continuam na mesma ordem (álbum e jogos salvos
  não mudam).

**Pênaltis**
* Série de 5 que termina antes quando um lado não alcança mais o outro; morte súbita decide na rodada.
* Chute no canto oposto ao pulo nunca é defendido; mesmo seed dá o mesmo resultado.
* Moedas só na vitória, limite de 3 por dia, livro-razão íntegro; escolhas inválidas bloqueadas;
  começar outra disputa conta como derrota.
* No navegador: bate, defende, recarrega no meio sem perder a disputa e joga até o fim.

**Quiz**
* 40 perguntas por matéria e nível (480), sem enunciados repetidos; ids antigos preservados.

**Elencos**
* Craques e lendas do mundo em coleções próprias, sem mudar as antigas e sem repetir ninguém.
* 20 clubes da Série A e clubes da Libertadores, todos à venda e com seleção conhecida.

**Compra, venda e saldo**
* Débito correto, carta no elenco e no banco.
* Sem jogador repetido; sem saldo negativo; jogador da academia ou inexistente bloqueado.
* Venda de titular bloqueada.
* Elenco mínimo.

**Ledger**
* Encadeamento por hash detecta alteração feita fora do jogo.

**Escalação**
* Autoescalação, química entre 0 e 100.
* Jogador repetido, formação inexistente e capitão reserva são recusados.
* Troca titular ↔ reserva.

**Simulação**
* Determinismo (mesmo seed e decisões dão o mesmo resultado).
* Placar coerente com os eventos.
* Limite de substituições e decisão fora de hora.
* Prêmio por dificuldade e por gols.
* W.O. ao abandonar.
* Decisões inválidas e repetição da mesma partida são rejeitadas.

**Recompensas**
* Campeonatos: 300 edições simuladas de cada um terminam com campeão e colocação coerentes; pênaltis decidem empates; prêmio pago uma vez.
* Treino e estádio: limites, custos, efeito em campo e bilheteria só em casa.
* Progresso em arquivo: sem PIN; arquivo errado, cortado ou alterado é recusado sem perder o progresso atual.
* Subir de nível: uma figurinha por nível, com a raridade certa; repetida quando o elenco está cheio.
* Loja de pacotes: desconta o saldo, sem saldo negativo nem compra dupla, e revender dá prejuízo na média.
* Pacotes: cartas do nível do pacote, sorte de um nível acima perto da chance anunciada; não abre duas vezes.
* Missões resgatadas uma vez só e renovadas no dia seguinte.
* Conquistas.

**Quiz Escolar**
* Estrutura do banco: 480 perguntas, ids únicos, 4 alternativas distintas.
* Respostas de Matemática recalculadas.
* Raridade por nível (Comum, Raro, Épico, Lendário).
* Todos os níveis abertos desde o começo.
* Resposta única; sair no meio guarda a rodada e a pergunta.
* Um jogador por rodada de 5, só com 3 acertos ou mais, em todos os níveis; sem limite de rodadas por dia.
* O jogador ganho entra na melhor posição, e times com mais craques ganham mais jogos (simulação).
* Repetidas; missão; conquista.

**Responsável**
* PIN com hash PBKDF2 (nunca em texto puro), bloqueio após 5 erros.
* Limite e liberação exigem PIN, e o erro conta para o bloqueio.
* Uso limitado a 120 s por chamada.

**LGPD**
* Exportação dos dados.
* Exclusão completa dos dados do aparelho.

**PWA**
* Manifesto (standalone, ícones) e service worker ativo.

**Site publicado** (https://craques-fc.netlify.app, Chromium com perfil Pixel 7)
* Abre com status 200 e CSP `connect-src 'self'`.
* Cadastro com PIN e fundação do clube; aviso "Progresso salvo neste aparelho".
* Área dos pais pede o PIN.
* Manifesto (standalone, 3 ícones) e service worker registrados; abre sem internet.

## Não testado / pendente


* Restaurar um backup baixado (a função ainda não existe).
* Navegadores além do Chromium (Safari/iOS e Firefox).
* Balanceamento do motor: simulações de 300 partidas por adversário mostraram progressão
  de dificuldade coerente (fácil ≈ 40% de vitórias com o time inicial; lenda ≈ 0%). O ajuste
  fino depende de testes com crianças.
