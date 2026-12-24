# ⚽ CRAQUES FC

Jogo mobile (PWA) de gerenciamento de futebol para crianças de 9 a 10 anos. Mistura
time de cartas, gerenciamento de clube, álbum de figurinhas, mercado, evolução de
jogadores, partidas automáticas e interativas e um **Quiz Escolar** de Português,
Matemática e Ciências.

> **Dados de demonstração.** Todos os jogadores, clubes, ligas e valores são **fictícios**
> e aparecem com o selo **DEMO** nas cartas. Não há fotos, escudos ou marcas reais. Os
> avatares são ilustrações originais em SVG. A integração com uma API esportiva licenciada
> está preparada, mas não está conectada (ver `src/domain/catalog/provider.ts`).

> **Sem dinheiro real.** Não existem compras, anúncios, chat ou apostas. Pacotes são ganhos
> jogando (partidas, missões, conquistas e coleções) e as chances de cada pacote aparecem no app.

---

## Como rodar

Requisitos: Node 22+.

```bash
cd craques-fc
npm install
npm run dev
```

Depois abra http://localhost:5173. Sem configuração, o jogo roda em **modo demonstração**:
as regras rodam no aparelho e o progresso fica salvo no navegador (localStorage).

Build de produção e prévia (como no celular):

```bash
npm run build
npm run preview
```

Em seguida abra http://localhost:4173. No Chrome do celular, use “Instalar app”.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | checagem de tipos + build de produção (PWA) |
| `npm test` | testes unitários e de componentes (Vitest) |
| `npm run test:db` | sobe um PostgreSQL temporário, aplica as migrations e o seed, e testa as funções SQL e as Edge Functions |
| `npm run test:e2e` | testes ponta a ponta no navegador (Playwright, perfil de celular) |
| `npm run test:all` | todos os testes acima |
| `npm run seed:sql` | gera `supabase/seed.sql` a partir do catálogo, das missões e do quiz do app |
| `npm run sync:edge` | copia `src/domain` para as Edge Functions (as mesmas regras no servidor) |
| `npm run icons` | gera os ícones PNG do PWA a partir de `public/favicon.svg` |

---

## Modo online (Supabase): o que precisa ser fornecido

**O Supabase ainda não está conectado neste projeto.** A integração está pronta e testada
contra um PostgreSQL local, mas nenhum projeto Supabase foi criado ou alterado. Para ativar:

1. **Crie um projeto Supabase dedicado ao jogo.** Não reaproveite o banco de outro produto.
2. Aplique as migrations e o seed, com a [Supabase CLI](https://supabase.com/docs/guides/cli):
   ```bash
   cd craques-fc
   supabase link --project-ref <ref-do-projeto>
   supabase db push
   psql "<connection-string>" -f supabase/seed.sql
   ```
3. Publique as Edge Functions. Elas recalculam as partidas no servidor:
   ```bash
   npm run sync:edge
   supabase functions deploy start-match
   supabase functions deploy finish-match
   ```
   Opcional: `supabase secrets set ALLOWED_ORIGINS=https://seu-dominio` para restringir o CORS.
4. Em **Authentication**, mantenha a confirmação de e-mail ligada. Quem cria a conta é o **responsável**.
5. Configure o app (Netlify ou `.env.local`) **somente com as chaves públicas**:
   ```
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon/publishable key>
   ```
   ⚠️ A chave `service_role` **nunca** vai para o app. Ela existe apenas nas Edge Functions,
   onde o Supabase a injeta automaticamente.

Com essas variáveis definidas no build, o app passa para o modo online. A conta do
responsável é exigida e **todas** as operações (compra, venda, pacotes, missões, quiz e
partidas) são validadas no servidor.

### Publicação (Netlify)

O `netlify.toml` já está pronto: base `craques-fc`, cabeçalhos de segurança e CSP. **Nada
foi publicado.** Para publicar, crie o site no Netlify apontando para este repositório e
defina as duas variáveis acima, se for usar o modo online.

---

## Estrutura

```
craques-fc/
├─ src/
│  ├─ domain/          regras puras em TypeScript (rodam no app, nos testes e nas Edge Functions)
│  │  ├─ catalog/      catálogo demo, importador CSV, interface para API licenciada
│  │  ├─ match/        motor de partida determinístico (seed + decisões → resultado)
│  │  ├─ quiz/         regras do quiz (quiz.ts), tipos/rótulos (questions.ts), gabarito (bank.ts)
│  │  └─ game.ts       comandos: comprar, vender, escalar, pacotes, missões, quiz…
│  ├─ services/        LocalBackend (demo), SupabaseBackend (online), responsável (PIN/limite)
│  ├─ store/           estado global e ações com carregamento e erro
│  ├─ screens/         telas (Início, Clube, Elenco, Escalação, Álbum, Mercado, Quiz…)
│  └─ components/      cartas, escudos, abertura de pacote, PIN, layout
├─ supabase/
│  ├─ migrations/      0001 schema · 0002 segurança/RLS · 0003 funções do jogo
│  ├─ functions/       start-match e finish-match (Deno) + _shared/domain (cópia gerada)
│  └─ seed.sql         gerado por `npm run seed:sql`
├─ tests/              unit (Vitest) · db (node:test + pg, Deno) · e2e (Playwright)
└─ docs/               arquitetura, modelo de dados, segurança/LGPD, game design, backlog, testes
```

Documentação detalhada:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): arquitetura e fluxo das operações
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md): tabelas, restrições e funções
- [docs/SECURITY_LGPD.md](docs/SECURITY_LGPD.md): segurança infantil, LGPD e limitações conhecidas
- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): economia, raridades, partidas e Quiz Escolar
- [docs/BACKLOG.md](docs/BACKLOG.md): fases 2 a 6
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md): o que foi testado e os resultados
