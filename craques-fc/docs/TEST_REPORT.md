# Relatório de testes

Execução em 24/12/2026, em contêiner Linux:
* Node 22.24;
* PostgreSQL 16 local (temporário);
* Deno 2.9;
* Chromium com perfil de celular Pixel 7.

| Suíte | Comando | Resultado |
|---|---|---|
| Tipos (TypeScript estrito) | `npm run typecheck` | ✅ sem erros |
| Cópia do domínio nas Edge Functions | `npm run check:edge` | ✅ em dia |
| Unitários + componentes (Vitest) | `npm test` | ✅ **52/52** |
| Funções SQL, RLS e segurança (Postgres real) | `npm run test:db` | ✅ **51/51** |
| Edge Functions contra o banco (Deno) | `npm run test:db` (com Deno) | ✅ **2/2** |
| Ponta a ponta no navegador (Playwright) | `npm run test:e2e` | ✅ **7/7** |
| Build de produção + PWA | `npm run build` | ✅ service worker e manifesto gerados |

## O que está coberto

**Cadastro e login**
* Onboarding do responsável (PIN e consentimento) e fundação do clube.
* Autosave ao recarregar.
* Perfil do jogo criado sob demanda (sem gatilho em `auth.users`) e convivência com outro sistema no mesmo banco (gatilhos, tabelas e permissões do vizinho intactos).
* Bloqueio sem login.

**Compra, venda e saldo**
* Débito correto, carta no elenco e no banco.
* Idempotência por `request_id`.
* Sem jogador repetido; sem saldo negativo; jogador da academia ou inexistente bloqueado.
* Venda de titular bloqueada; carta de outro clube bloqueada.
* Preço de venda igual no app e no servidor.
* Elenco mínimo.

**Ledger**
* Encadeamento por hash detecta alteração (modo demo).
* No banco: soma dos lançamentos = saldo, sequência contínua, imutável até para o dono do banco.

**Segurança**
* O app não altera saldo, não cria cartas ou lançamentos e não lê perfis, auditoria nem o
  gabarito do quiz.
* RLS isola os clubes.
* Anônimo não executa funções.
* Só a `service_role` inicia e finaliza partidas.

**Escalação**
* Autoescalação, química entre 0 e 100.
* Jogador repetido, formação inexistente e capitão reserva são recusados; carta de outro
  clube também.
* Troca titular ↔ reserva.

**Simulação**
* Determinismo (mesmo seed e decisões dão o mesmo resultado).
* Placar coerente com os eventos.
* Limite de substituições e decisão fora de hora.
* Prêmio por dificuldade e por gols.
* W.O. ao abandonar.
* Placar absurdo rejeitado.
* **Revalidação no servidor:** a Edge Function recalcula com o seed guardado; decisões
  inválidas, partida de outro clube e repetição são rejeitadas.

**Recompensas**
* Pacotes: chances somam 100% e a raridade garantida sai; não abre duas vezes.
* Missões resgatadas uma vez só e renovadas no dia seguinte.
* Conquistas.

**Quiz Escolar**
* Estrutura do banco: 96 perguntas, ids únicos, 4 alternativas distintas.
* Respostas de Matemática recalculadas.
* Pergunta enviada **sem gabarito**.
* Raridade por nível (Comum, Raro, Épico, Lendário).
* Desbloqueio com 2 acertos.
* Resposta única; pular conta como erro.
* Limites diários de prêmios e perguntas; renovação no dia seguinte.
* Repetidas; missão; conquista.
* O build online **não contém o gabarito** (verificado no bundle).

**Responsável**
* PIN com hash (bcrypt no servidor), bloqueio após 5 erros.
* Limite e liberação exigem PIN, e o erro conta para o bloqueio.
* Uso limitado a 120 s por chamada.

**LGPD**
* Exportação dos dados.
* Exclusão completa, inclusive da conta de acesso.

**PWA**
* Manifesto (standalone, ícones) e service worker ativo.

## Não testado / pendente

* **Supabase real (projeto Erbe, schema `craques`):** migrations e seed aplicados e conferidos
  por impressão digital (`scripts/seed-fingerprint.sql`): as 11 linhas batem com o banco local.
  Também foi feito um teste de fumaça das RPCs dentro de uma transação sempre desfeita: criar
  clube, comprar, bloquear a compra duplicada, vender, negar leitura do gabarito, negar alteração
  direta do saldo, bloquear nível do quiz e premiar acerto. Depois foi conferido que nada ficou
  gravado. As Edge Functions `start-match` e `finish-match` foram publicadas (status ACTIVE,
  `verify_jwt` ligado). Os bundles publicados foram testados localmente antes: OPTIONS → 200,
  POST sem login → 401 `NAO_AUTENTICADO`, GET → 405. Ainda não testados: uma partida completa
  contra as funções publicadas (exige expor o schema `craques` e uma conta real; nenhum teste
  cria usuário no projeto da Erbe) e o adaptador `supabase-js` (`_shared/supabase-db.ts`).
  O equivalente com SQL direto foi testado.
* Publicação no Netlify: feita em modo local (https://craques-fc.netlify.app). O build no Netlify
  terminou sem erros.
* Navegadores além do Chromium (Safari/iOS e Firefox).
* Balanceamento do motor: simulações de 300 partidas por adversário mostraram progressão
  de dificuldade coerente (fácil ≈ 40% de vitórias com o time inicial; lenda ≈ 0%). O ajuste
  fino depende de testes com crianças.
