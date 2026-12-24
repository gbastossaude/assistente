# Backlog por fases

## ✅ Fase 1 (esta entrega)

* App React/TS/Vite/Tailwind/Framer Motion com identidade visual e PWA instalável.
* Telas:
  * Dashboard, Meu Clube, Meu Elenco, Escalação (arrastar ou tocar), Álbum e coleções;
  * pacotes com animação, Mercado (comprar, vender, filtros, comparar), Carteira e ledger;
  * Partidas (automática e interativa), Missões e conquistas, Histórico;
  * **Quiz Escolar**, Área do responsável.
* Catálogo demo de 422 jogadores fictícios, importador CSV e interface para API licenciada.
* Supabase:
  * schema, RLS e funções RPC transacionais;
  * Edge Functions de partida;
  * seed gerado do código.
* Testes:
  * 52 unitários/componentes;
  * 46 SQL e 2 das Edge Functions no Postgres;
  * 7 E2E no navegador.

## Fase 2: conexão e publicação

* ~~Aplicar migrations e seed~~ (feito no projeto Erbe, schema `craques`). ~~Publicar as Edge Functions~~ (feito). Falta: expor o schema `craques` na Data API (ação manual no painel) e jogar uma partida completa de verdade.
* ~~Publicar no Netlify~~ (feito em modo local: craques-fc.netlify.app). Falta: domínio próprio e restaurar backup de dados no modo local.
* Política de privacidade e termos, com revisão jurídica (inclusive sobre pacotes aleatórios).
* Monitoramento de erros sem dados pessoais.

## Fase 3: campeonatos (fictícios)

* Liga nacional com turno e returno, usando a tabela `standings` (já criada).
* Copa nacional (mata-mata), Taça continental, Liga dos campeões e Copa mundial de clubes.
* Calendário, troféus na sala de troféus e prêmios por fase.

## Fase 4: progressão

* Centro de treinamento (`training_sessions`): treinos que dão XP por atributo, com
  descanso e cansaço.
* Potencial: cartas evoluem até o potencial com treino e jogos.
* Academia de jovens: revelação de talentos (categoria `academia`).
* Estádio: níveis, capacidade e bônus de torcida (`stadiums`).

## Fase 5: conteúdo e dados

* Conectar uma API esportiva **licenciada** (`LicensedPlayerProvider`), com atualização
  periódica e selo de fonte.
* Tela administrativa (responsável) para importar CSV.
* Mais perguntas no quiz:
  * novos temas: História, Geografia, Inglês;
  * revisão pedagógica;
  * relatório de desempenho por matéria para o responsável.

## Fase 6: qualidade e alcance

* Acessibilidade (leitor de tela, contraste e áudio da narração).
* Modo offline completo no modo online (fila de ações com reconciliação no servidor).
* Testes de carga das funções RPC. Testes E2E contra o Supabase real (staging).
