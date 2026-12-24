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

## Onde jogar

**https://craques-fc.netlify.app** (publicado no Netlify, site `craques-fc`).

Esta versão roda em **modo local**: sem conta e sem servidor. O progresso fica salvo no próprio
navegador do aparelho e nenhum dado vai para o Supabase. Para não perder o progresso:
instale na tela inicial (no iPhone: Compartilhar → Adicionar à Tela de Início), não limpe os
dados do navegador e use sempre o mesmo aparelho. A área do responsável tem "Baixar meus dados".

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

## Modo online (Supabase)

### Situação atual

O banco do jogo **foi instalado no projeto Supabase já existente "Erbe"** (ref
`yhzdwghgnobhmfitdzfb`, região sa-east-1), a pedido do dono, sem criar um projeto novo.
Tudo o que é do jogo fica **isolado no schema `craques`**:

* migrations `0001`–`0003` aplicadas, com tabelas, RLS e funções (54) no schema `craques`;
* seed com o catálogo demo aplicado: 422 jogadores, 32 adversários, 33 coleções, 96 perguntas
  do quiz, missões, conquistas, formações e competições;
* conferência por impressão digital (`scripts/seed-fingerprint.sql`): todas as tabelas e funções
  batem com o banco de testes local;
* Edge Functions **`start-match` e `finish-match` publicadas** (versão 1, `verify_jwt` ligado).
  Os nomes não colidem com as 6 funções da Erbe, que continuam nas mesmas versões. Cada uma foi
  publicada como um único arquivo gerado a partir de `supabase/functions/<nome>` com
  `deno bundle --external 'npm:*' --platform deno supabase/functions/<nome>/index.ts`;
* nada do sistema da Erbe foi alterado: schemas `public`, `besmart` e `atendimento`, triggers
  de `auth.users` e permissões continuam iguais. O jogo **não** cria trigger em `auth.users`.
  O perfil do jogo é criado quando a criança monta o clube.

**Ainda não feito:**

1. **Expor o schema `craques`** na API, uma ação manual no painel: *Project Settings → Data API →
   Exposed schemas* → adicionar `craques`. Sem isso o app e as Edge Functions não alcançam as RPCs.
2. (Opcional) restringir o CORS das Edge Functions ao domínio do jogo com o secret
   `ALLOWED_ORIGINS`, quando o domínio existir. Hoje o padrão é `*`; a proteção real é o login.
3. **URLs de redirecionamento** do Auth para o domínio do jogo, quando ele for publicado.
4. Configurar o app (Netlify ou `.env.local`) **somente com as chaves públicas**:
   ```
   VITE_SUPABASE_URL=https://yhzdwghgnobhmfitdzfb.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon/publishable key do projeto>
   ```
   ⚠️ A chave `service_role` **nunca** vai para o app. Ela existe apenas nas Edge Functions,
   onde o Supabase a injeta automaticamente.

### Convivência com o sistema da Erbe (importante)

O projeto compartilha o mesmo **Auth** com o CRM da Erbe. Os triggers da própria Erbe em
`auth.users` (`trg_ao_criar_usuario` e `on_auth_user_created`) continuam ativos. Por isso, **cada
conta criada no jogo também gera um perfil "pendente" no CRM** e as categorias financeiras
padrão. Isso só muda se o dono autorizar ajustar esses triggers. O jogo não mexe neles.

`delete_my_data` (LGPD) apaga os dados do jogo e só remove o login se ele tiver sido criado
pelo jogo (`raw_user_meta_data.app = 'craques-fc'`). Um login do CRM nunca é apagado pelo jogo.

### Para instalar em outro projeto (do zero)

```bash
cd craques-fc
supabase link --project-ref <ref-do-projeto>
supabase db push
psql "<connection-string>" -f supabase/seed.sql
npm run sync:edge
supabase functions deploy start-match
supabase functions deploy finish-match
```
Depois, exponha o schema `craques` (Data API) e, se quiser restringir o CORS, use
`supabase secrets set ALLOWED_ORIGINS=https://seu-dominio`. Em **Authentication**, mantenha a
confirmação de e-mail ligada. Quem cria a conta é o **responsável**.

Com as variáveis definidas no build, o app passa para o modo online. A conta do responsável é
exigida e **todas** as operações (compra, venda, pacotes, missões, quiz e partidas) são
validadas no servidor.

### Publicação (Netlify)

Publicado em **https://craques-fc.netlify.app** em modo local (build sem variáveis do Supabase).
O site foi enviado direto desta pasta, sem ligação com o Git. Para republicar, rode o deploy a
partir de uma cópia de `craques-fc/` **sem** a linha `base = "craques-fc"` do `netlify.toml`.
Essa linha só vale quando o Netlify é ligado ao repositório inteiro. Para o modo online,
defina as duas variáveis acima no site e publique de novo.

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
