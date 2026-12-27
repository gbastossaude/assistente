# Game design

## Raridades

| Raridade | Overall | Visual |
|---|---|---|
| Comum | 65–74 | moldura prata |
| Raro | 75–84 | moldura azul |
| Épico | 85–91 | moldura roxa com brilho |
| Lendário | 92–99 | moldura dourada com brilho e halo |

## Economia (valores em `src/domain/economy.ts`)

* **Início:** 20.000 moedas, 18 jogadores da academia (média 65) e 1 pacote Prata de boas-vindas.
* **Valor de mercado:** `1000 × 1,18^(overall − 62)`, ajustado por posição e idade. A venda
  rende 70% do valor (+3% por nível da carta).
* **Elenco:** mínimo de 14 e máximo de 30 jogadores. Banco de até 7 reservas.

**Prêmio por partida** (vitória / empate / derrota), mais 50 moedas por gol (máximo de 6 gols):

| Dificuldade | Vitória | Empate | Derrota |
|---|---|---|---|
| Fácil | 800 | 400 | 200 |
| Médio | 1.200 | 600 | 300 |
| Difícil | 1.800 + pacote Bronze | 900 | 400 |
| Lenda | 2.600 + pacote Prata | 1.300 | 500 |

**Missões diárias:** jogar, vencer, marcar gols, abrir pacote, negociar, salvar escalação e
acertar 2 perguntas do quiz.

**Conquistas:** 8, entre elas “Craque da escola”, por 20 acertos no quiz.

**Coleções:** uma por clube fictício, mais Lendas Fictícias, Estrelas do Mundo, Lendas Reais, Craques da Europa, das Américas, da África e da Ásia, Lendas do Mundo e Ídolos do Futebol (jogadores reais; prêmio de 10.000 moedas + Pacote Lendário cada). A aba **Lendas** do Álbum reúne as coleções de lendas, e as figurinhas que faltam mostram o nome do jogador.

## Pacotes (ganhos jogando ou comprados com moedas do jogo; chances visíveis no app)

Cada pacote traz jogadores do seu nível. Com sorte, uma carta vem um nível acima (chance por carta):

| Pacote | Cartas | Nível das cartas | Sorte (por carta) | Preço (moedas) |
|---|---|---|---|---|
| Bronze | 3 | Comum | 15% de vir um Raro | 15.000 |
| Prata | 4 | Raro | 12% de vir um Épico | 80.000 |
| Ouro | 5 | Épico | 10% de vir um Lendário | 340.000 |
| Lendário | 5 | Lendário (craques atuais) | 12% de vir uma Lenda do futebol | 900.000 |

* **Loja** (pedido do responsável): só com moedas do jogo, que não são vendidas. O preço fica acima
  da revenda média das cartas (13.800 / 73.000 / 305.200 / 828.600), para que comprar e revender
  dê prejuízo na média. Se mudar o catálogo ou as chances, refaça essa conta (há um teste).
* A carta da sorte é revelada por último, com o aviso “🍀 Que sorte!”.
* As lendas Épicas (e as poucas Raras) saem nos pacotes do seu nível; as Lendárias, na sorte do
  Ouro e do Lendário ou no quiz Desafio. As lendas reais (Messi, Suárez, Pelé…) também podem ser
  contratadas no Mercado pelo valor cheio.

## Partidas

* **Força do time:**
  * atributos × adaptação à posição × cansaço;
  * estilo da formação × estratégia;
  * química (0,9 a 1,1) e bônus do capitão.
* **Aleatoriedade controlada:** seed determinística.
* **Modo automático:** velocidade 1×, 3× ou 8×, e “Fim”.
* **Modo interativo:** pausas aos 15', 30', 45', 60' e 75', com:
  * estratégia (atacar, defender, pressionar, equilibrado);
  * até 5 substituições;
  * troca de formação.
* **Adversários:** 32 clubes fictícios em 4 dificuldades. A IA ajusta a tática aos 60' e 75'.

## Nível do clube

* XP por partida: vitória 40, empate 25, derrota 15. Do nível n para o n+1 são n × 200 XP.
* Cada nível alcançado dá **uma figurinha**, revelada no fim da partida: níveis 2 a 4, Rara; 5 a 9,
  Épica; do 10 em diante, Lendária. O sorteio prefere quem ainda não está no álbum.
* Vale para as subidas daqui em diante; níveis alcançados antes desta regra não dão figurinha.

## Campeonatos (fictícios, todos liberados)

| Campeonato | Formato | Campeão | Vice | 3º / semifinalista |
|---|---|---|---|---|
| Copa do Bairro | mata-mata, 8 times | 3.000 + Bronze | 1.500 | 500 |
| Liga Nacional | 8 times, 7 rodadas | 10.000 + Prata | 5.000 + Bronze | 2.500 |
| Taça das Américas | mata-mata, 8 times | 12.000 + Ouro | 6.000 + Prata | 2.500 |
| Copa das Estrelas | mata-mata, 8 times | 20.000 + Ouro | 10.000 + Prata | 4.000 |
| Mundial dos Craques | mata-mata, 16 times | 40.000 + Lendário | 20.000 + Ouro | 8.000 + Prata |

* Os prêmios se somam aos da partida. Dá para jogar vários ao mesmo tempo e repetir em novas edições.
* Empate no mata-mata: a criança bate e defende os pênaltis. Final em campo neutro.
* Desempate da liga: pontos, vitórias, saldo e gols feitos.
* Os jogos dos outros times são sorteados pela força de cada um ao fim da rodada.
* Sair no meio não é derrota: o mesmo jogo recomeça, com o mesmo sorteio e a mesma escalação. No modo
  interativo, ordens diferentes podem mudar o resultado.
* Dificuldade medida com o time inicial: vitória em cerca de 40% dos jogos na Copa do Bairro e 9% no Mundial.

## Treinamento

* 5 treinos por dia; cada jogador treina uma vez por dia.
* Minijogo de mira: perfeito (+2 no atributo e 60 XP), bom (+1 e 40 XP), regular (+1 e 20 XP).
* Até +6 por atributo de cada carta (máximo 99). Vale nas partidas; a finalização vale também nos pênaltis.
  O overall da carta só sobe pelo nível.

## Estádio

* 8 níveis, de 5.000 a 90.000 lugares. Custos: 10.000, 25.000, 50.000, 100.000, 200.000, 350.000 e 600.000.
* Cada nível acima do 1º dá +150 moedas de bilheteria e +0,5% de força, só nos jogos em casa (e nos amistosos).

## Quiz Escolar (Português, Matemática e Ciências, 9 e 10 anos)

* 480 perguntas, 40 por matéria e nível, baseadas na BNCC do 4º e 5º ano.
* Cada pergunta traz uma explicação curta, mostrada depois da resposta.
* **Rodadas de 5 perguntas, um jogador por rodada:** quem acerta a maioria (3 ou mais) ganha uma carta no
  fim. Vale em todos os níveis (`QUIZ_ROUND_SIZE` e `QUIZ_ROUND_WIN`), e quanto mais difícil, mais rara:

| Nível | Carta |
|---|---|
| Fácil | Comum |
| Médio | Raro |
| Difícil | Épico |
| Desafio | Lendário |

* Sair no meio não perde a rodada: ela continua na mesma pergunta. Trocar de nível ou de matéria começa outra.
* No fim, o jogo oferece colocar o jogador ganho entre os titulares e mostra a nova força do time.
* **Liberado a qualquer momento e sem limites** (pedido do responsável): todos os níveis ficam
  abertos desde o começo, sem limite de rodadas por dia.
* Por padrão, o quiz não gasta o tempo de jogo e continua aberto quando ele acaba. O responsável
  pode mudar isso na área dos pais (exige o PIN).
* Se a criança já tem o jogador ou o elenco está cheio, a carta vai para as **repetidas** do
  álbum. Repetidas podem ser trocadas por moedas ou por XP.
* **Para adicionar perguntas:** edite `src/domain/quiz/bank.ts` e rode `npm run seed:sql`.
  Um teste confere a estrutura e recalcula as respostas de Matemática.

## Força do time e vitórias

Quanto melhores os titulares, maior a força (overall) do time e mais jogos ele ganha. Vitórias em
simulação, com N jogadores ganhos no quiz Desafio e a melhor escalação:

| Jogadores | Força | Fácil | Médio | Difícil | Lenda |
|---|---|---|---|---|---|
| 0 (time inicial) | 66 | 43% | 32% | 18% | 1% |
| 3 | 72 | 67% | 54% | 30% | 8% |
| 6 | 79 | 84% | 73% | 49% | 15% |
| 12 | 88 | 97% | 97% | 82% | 45% |

## Disputa de pênaltis
* 5 cobranças para cada lado e morte súbita se empatar (até 15 por lado).
* Na vez de bater, a criança escolhe um de 6 cantos; o goleiro do computador tenta adivinhar
  (22% no Fácil até 45% no Lenda). No alto é mais difícil de defender, mas a bola pode ir para fora.
* Na vez de defender, ela escolhe para onde o goleiro pula (esquerda, meio ou direita).
* Batedores: os 5 jogadores do elenco com mais finalização; goleiro: o melhor do elenco.
* Cada cobrança é sorteada com um seed salvo no começo: fechar o app não muda o resultado e
  começar outra disputa sem terminar conta como derrota.
* Vitória vale 400 moedas, no máximo 3 vitórias premiadas por dia. Escolhendo ao acaso, a
  criança vence cerca de 57% no Fácil, 48% no Médio, 36% no Difícil e 27% no Lenda.

## Quiz Escolar
* 480 perguntas: 40 por matéria (Português, Matemática, Ciências) em cada nível.
* A resposta certa fica espalhada entre A, B, C e D.

