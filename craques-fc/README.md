# ⚽ CRAQUES FC

Jogo mobile (PWA) de gerenciamento de futebol para crianças de 9 a 10 anos. Mistura
time de cartas, gerenciamento de clube, álbum de figurinhas, mercado, evolução de
jogadores, partidas automáticas e interativas e um **Quiz Escolar** de Português,
Matemática e Ciências.

> **Jogadores fictícios e reais.** Valores, moedas e os clubes adversários das partidas são
> **fictícios**; os jogadores inventados têm o selo **DEMO**. Os **955 jogadores reais** têm o
> selo **REAL** e só o nome (e o clube, quando há) é real: o desenho é uma ilustração original do
> jogo, com traços simples que lembram o jogador (`src/domain/catalog/real-looks.ts`), e o overall, os atributos e a idade são **estimativas** do CRAQUES FC, não dados oficiais.
> Não há fotos, escudos, uniformes oficiais ou marcas.
> * 65 craques em atividade ("Estrelas do Mundo") e 70 lendas ("Lendas Reais"), sem clube
>   (ver `src/domain/catalog/real-catalog.ts`);
> * mais 245 craques do mundo, agrupados por continente da seleção, e mais 119 lendas ("Lendas do
>   Mundo") e 155 ídolos ("Ídolos do Futebol"), também sem clube (ver `src/domain/catalog/world-stars.ts`);
> * **Brasileirão e Libertadores:** 301 jogadores de 33 clubes (os 20 da Série A e 13
>   estrangeiros da Libertadores), com os mais conhecidos de cada elenco de referência da
>   temporada 2025/26. Não é uma fonte oficial: elencos mudam e a lista pode estar desatualizada;
>   clubes menos conhecidos têm menos jogadores (ver `src/domain/catalog/club-squads.ts`).

> **Sem dinheiro real.** Não existem compras com dinheiro, anúncios, chat ou apostas. Pacotes são
> ganhos jogando (partidas, missões, conquistas e coleções) ou comprados com as moedas do jogo,
> que não são vendidas. As chances de cada pacote aparecem no app.

## Onde jogar

**https://craques-fc.netlify.app** (publicado no Netlify, site `craques-fc`).

O jogo roda **só no aparelho**: sem conta e sem servidor. A área dos pais é protegida por PIN.
O progresso fica salvo no navegador e nada é enviado para a internet.

Também dá para jogar **campeonatos**, fazer **treinos**, melhorar o **estádio** e, em **Menu → Baixar no
celular**, instalar o app e **salvar ou restaurar o progresso em arquivo**.

**Instalar no celular**
* Android (Chrome): abra o site → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
* iPhone (Safari): abra o site → botão **Compartilhar** → **Adicionar à Tela de Início**.

Depois de instalado, o jogo abre como um app e funciona sem internet.

**Para não perder o progresso:** use sempre o mesmo aparelho e o mesmo navegador e não limpe
os dados do site. No iPhone, jogue pelo ícone da tela inicial: o Safari pode apagar dados de
sites pouco usados. A área do responsável tem **Baixar meus dados** (ainda não há como restaurar).

---

## Como rodar

Requisitos: Node 22+.

```bash
cd craques-fc
npm install
npm run dev
```

Depois abra http://localhost:5173. As regras rodam no aparelho e o progresso fica salvo no
navegador (localStorage).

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
| `npm run test:e2e` | testes ponta a ponta no navegador (Playwright, perfil de celular) |
| `npm run test:all` | todos os testes acima |
| `npm run icons` | gera os ícones PNG do PWA a partir de `public/favicon.svg` |

---

## Publicação

Publicado no Netlify em **https://craques-fc.netlify.app** (site `craques-fc`). O site foi
enviado direto desta pasta, sem ligação com o Git. Para republicar, rode o deploy a partir de
uma cópia de `craques-fc/` **sem** a linha `base = "craques-fc"` do `netlify.toml`. Essa linha
só vale quando o Netlify é ligado ao repositório inteiro. Nenhuma variável de ambiente é necessária.

O modo online com Supabase foi **retirado** a pedido do dono: o jogo não usa banco de dados,
contas nem servidor.

---

## Estrutura

```
craques-fc/
├─ src/
│  ├─ domain/          regras puras em TypeScript (rodam no app e nos testes)
│  │  ├─ catalog/      catálogo demo, importador CSV, interface para API licenciada
│  │  ├─ match/        motor de partida determinístico (seed + decisões → resultado)
│  │  ├─ quiz/         regras do quiz (quiz.ts), tipos/rótulos (questions.ts), gabarito (bank.ts)
│  │  └─ game.ts       comandos: comprar, vender, escalar, pacotes, missões, quiz…
│  ├─ services/        LocalBackend (salva no aparelho) e responsável (PIN, consentimento, limite)
│  ├─ store/           estado global e ações com carregamento e erro
│  ├─ screens/         telas (Início, Clube, Elenco, Escalação, Álbum, Mercado, Quiz…)
│  └─ components/      cartas, escudos, abertura de pacote, PIN, layout
├─ tests/              unit (Vitest) · e2e (Playwright)
└─ docs/               arquitetura, modelo de dados, segurança/LGPD, game design, backlog, testes
```

Documentação detalhada:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): arquitetura e fluxo das operações
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md): o que fica salvo no aparelho
- [docs/SECURITY_LGPD.md](docs/SECURITY_LGPD.md): segurança infantil, LGPD e limitações conhecidas
- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): economia, raridades, partidas e Quiz Escolar
- [docs/BACKLOG.md](docs/BACKLOG.md): fases 2 a 6
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md): o que foi testado e os resultados
