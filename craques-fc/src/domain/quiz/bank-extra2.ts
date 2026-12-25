/**
 * Segundo pacote de perguntas extras do Quiz Escolar (9 e 10 anos, referência BNCC).
 * Entram DEPOIS das perguntas de bank.ts e bank-extra.ts, para não mudar os ids já usados.
 */
import type { QuizLevel, QuizSubject } from './questions.ts';
import { spread, type Row } from './bank-extra.ts';

// ---------------------------------------------------------------------------
// PORTUGUÊS
// ---------------------------------------------------------------------------
const PT_FACIL: Row[] = [
  ['Plural', 'Qual é o plural de "mão"?', ['mões', 'mães', 'mãos', 'mãoes'], 2, 'O plural de mão é mãos.'],
  ['Plural', 'Qual é o plural de "lápis"?', ['lápis', 'lápises', 'lápiss', 'lapises'], 0, '"Lápis" não muda no plural: um lápis, dois lápis.'],
  ['Feminino', 'Qual é o feminino de "boi"?', ['boia', 'vaca', 'bezerra', 'égua'], 1, 'O feminino de boi é vaca.'],
  ['Feminino', 'Qual é o feminino de "professor"?', ['professora', 'professorinha', 'professoa', 'professriz'], 0, 'Professor → professora: acrescenta-se o A.'],
  ['Diminutivo', 'Qual é o diminutivo de "gato"?', ['gatão', 'gatinho', 'gataria', 'gatuno'], 1, 'Gato → gatinho: algo pequeno.'],
  ['Aumentativo', 'Qual é o aumentativo de "bola"?', ['bolinha', 'bolão', 'boleira', 'boleiro'], 1, 'Bolão é uma bola grande. Bolinha é o diminutivo.'],
  ['Antônimo', 'Qual é o antônimo de "quente"?', ['morno', 'frio', 'fervendo', 'calor'], 1, 'Quente × frio.'],
  ['Antônimo', 'Qual é o antônimo de "subir"?', ['descer', 'pular', 'correr', 'andar'], 0, 'Subir × descer.'],
  ['Sinônimo', 'Qual palavra tem o mesmo sentido de "falar"?', ['calar', 'dizer', 'ouvir', 'escrever'], 1, 'Falar = dizer. "Calar" é o contrário.'],
  ['Sílabas', 'Quantas sílabas tem a palavra "goleiro"?', ['2', '3', '4', '5'], 1, 'Go-lei-ro: são 3 sílabas.'],
  ['Sílabas', 'Quantas sílabas tem a palavra "pé"?', ['1', '2', '3', '4'], 0, '"Pé" tem uma só sílaba.'],
  ['Alfabeto', 'Qual letra vem logo depois do "M" no alfabeto?', ['L', 'N', 'O', 'P'], 1, '…L, M, N, O, P…: depois do M vem o N.'],
  ['Vogais', 'Quantas vogais tem a palavra "bola"?', ['1', '2', '3', '4'], 1, 'B-O-L-A: as vogais são O e A.'],
  ['Substantivo', 'Qual destas palavras é um substantivo?', ['pular', 'feliz', 'cadeira', 'rápido'], 2, '"Cadeira" dá nome a um objeto.'],
  ['Pontuação', 'Qual sinal usamos no fim de uma frase que conta algo, como "Eu gosto de futebol"?', ['ponto final (.)', 'ponto de interrogação (?)', 'vírgula (,)', 'travessão (—)'], 0, 'Frases que afirmam algo terminam com ponto final.'],
];

const PT_MEDIO: Row[] = [
  ['Coletivo', 'Como se chama um grupo de peixes?', ['cardume', 'manada', 'matilha', 'revoada'], 0, 'Cardume é o coletivo de peixes.'],
  ['Coletivo', 'Um grupo de ovelhas é chamado de:', ['rebanho', 'alcateia', 'enxame', 'cardume'], 0, 'Rebanho é o coletivo de ovelhas (e de gado).'],
  ['Coletivo', 'Um grupo de cães é chamado de:', ['matilha', 'cardume', 'pomar', 'frota'], 0, 'Matilha é o coletivo de cães.'],
  ['Coletivo', 'Um terreno com muitas árvores frutíferas é chamado de:', ['pomar', 'cardume', 'arquipélago', 'biblioteca'], 0, 'Pomar é o coletivo de árvores frutíferas.'],
  ['Verbo', 'Em "Maria escreveu uma carta", qual é o verbo?', ['Maria', 'escreveu', 'uma', 'carta'], 1, '"Escreveu" indica a ação.'],
  ['Adjetivo', 'Em "A camisa amarela é nova", quais palavras são adjetivos?', ['camisa e é', 'amarela e nova', 'a e é', 'camisa e nova'], 1, '"Amarela" e "nova" são características da camisa.'],
  ['Tempo verbal', 'Qual frase está no presente?', ['Eu estudei ontem.', 'Eu estudo agora.', 'Eu estudarei amanhã.', 'Eu estudava cedo.'], 1, '"Estudo agora" fala do que acontece neste momento.'],
  ['Plural', 'Qual é o plural de "papel"?', ['papels', 'papéis', 'papeles', 'papelis'], 1, 'Palavras terminadas em -el viram -éis: papel → papéis.'],
  ['Feminino', 'Qual é o feminino de "galo"?', ['gala', 'galinha', 'galeta', 'galoa'], 1, 'O feminino de galo é galinha.'],
  ['Sinônimo', 'Qual palavra pode substituir "começar" sem mudar o sentido?', ['terminar', 'iniciar', 'parar', 'acabar'], 1, 'Começar = iniciar.'],
  ['Antônimo', 'Qual é o antônimo de "vitória"?', ['triunfo', 'derrota', 'gol', 'campeonato'], 1, 'Vitória × derrota. "Triunfo" é sinônimo de vitória.'],
  ['Interpretação', '"Ana chegou cedo à escola porque queria brincar antes da aula." Por que Ana chegou cedo?', ['porque estava atrasada', 'porque queria brincar', 'porque não tinha aula', 'porque choveu'], 1, 'O texto explica: ela queria brincar antes da aula.'],
  ['G ou J', 'Qual é a escrita correta do animal de pescoço comprido?', ['girafa', 'jirafa', 'girrafa', 'jiraffa'], 0, 'Escreve-se "girafa", com G.'],
  ['R ou RR', 'Complete: "O ca__o do time chegou." (o veículo)', ['r', 'rr', 'rh', 'h'], 1, 'Para o som forte de R entre vogais, usamos RR: carro.'],
  ['Sílaba tônica', 'Qual é a sílaba mais forte da palavra "chuteira"?', ['chu', 'tei', 'ra', 'nenhuma'], 1, 'Chu-TEI-ra: a sílaba tônica é "tei".'],
];

const PT_DIFICIL: Row[] = [
  ['Tonicidade', 'A palavra "médico" é:', ['oxítona', 'paroxítona', 'proparoxítona', 'monossílaba'], 2, 'MÉ-di-co: a sílaba forte é a antepenúltima.'],
  ['Tonicidade', 'Qual destas palavras é paroxítona?', ['café', 'lápis', 'pássaro', 'jacaré'], 1, 'LÁ-pis: a sílaba forte é a penúltima.'],
  ['Advérbio', 'Em "Ela mora longe", a palavra "longe" é advérbio de:', ['tempo', 'lugar', 'modo', 'negação'], 1, '"Longe" indica onde: advérbio de lugar.'],
  ['Pronome', 'Complete: "As jogadoras chegaram. ___ estão prontas."', ['Ela', 'Eles', 'Elas', 'Nós'], 2, '"Elas" substitui "as jogadoras": feminino e plural.'],
  ['Preposição', 'Complete: "O gato dormiu ___ a mesa." (embaixo dela)', ['sobre', 'sob', 'sem', 'após'], 1, '"Sob" quer dizer embaixo. "Sobre" quer dizer em cima.'],
  ['Cela ou sela', 'Qual frase usa a palavra "cela" do jeito certo?', ['O cavalo usa uma cela.', 'O preso ficou na cela.', 'A cela do cavalo é de couro.', 'Sentei na cela da bicicleta.'], 1, '"Cela" (com C) é o quartinho de uma prisão. "Sela" (com S) é o assento do cavalo ou da bicicleta.'],
  ['Mas ou mais', 'Complete: "Quero ___ suco, por favor."', ['mas', 'mais', 'más', 'maz'], 1, '"Mais" indica quantidade.'],
  ['Sufixo', 'O que o final "-inho" indica em "carrinho"?', ['tamanho pequeno', 'profissão', 'lugar', 'tempo'], 0, '"-inho" forma o diminutivo.'],
  ['Prefixo', 'O que significa "desfazer"?', ['fazer de novo', 'desmanchar o que foi feito', 'fazer muito', 'fazer antes'], 1, 'O prefixo "des-" dá ideia de contrário: desfazer, desligar, desamarrar.'],
  ['Tipos de frase', 'Qual frase é interrogativa?', ['Que lindo dia!', 'Vamos ao parque?', 'O parque é grande.', 'Não fui ao parque.'], 1, 'A frase interrogativa faz uma pergunta e termina com "?".'],
  ['Concordância', 'Complete: "Os meninos estavam ___."', ['cansado', 'cansada', 'cansados', 'cansadas'], 2, 'Concorda com "os meninos": masculino e plural.'],
  ['Interpretação', '"Mesmo com dor no pé, Rafa jogou até o fim." O que isso mostra sobre Rafa?', ['que ele desistiu', 'que ele foi persistente', 'que ele não jogou', 'que ele gostou da dor'], 1, 'Ele continuou apesar da dor: foi persistente.'],
  ['Dígrafo', 'Qual palavra tem o dígrafo "LH"?', ['palha', 'placa', 'planta', 'plano'], 0, 'Em "pa-lha", o LH faz um só som.'],
  ['Acentuação', 'Por que a palavra "árvore" tem acento?', ['porque é oxítona', 'porque é proparoxítona', 'porque termina em E', 'porque é monossílaba'], 1, 'Todas as proparoxítonas são acentuadas: ÁR-vo-re.'],
  ['Encontro vocálico', 'Qual palavra tem um ditongo (duas vogais juntas na mesma sílaba)?', ['pai', 'saúde', 'dia', 'lua'], 0, 'Em "pai", A e I ficam na mesma sílaba. Em sa-ú-de, di-a e lu-a as vogais se separam.'],
];

const PT_DESAFIO: Row[] = [
  ['Figura de linguagem', '"A cidade dormia em silêncio." Qual figura de linguagem aparece?', ['personificação', 'hipérbole', 'onomatopeia', 'comparação'], 0, 'A cidade não dorme de verdade: recebeu uma ação humana.'],
  ['Figura de linguagem', '"Morri de rir com a piada!" é um exemplo de:', ['hipérbole (exagero)', 'comparação', 'rima', 'pergunta'], 0, 'Ninguém morre de rir: é um exagero.'],
  ['Figura de linguagem', '"Os olhos dela são duas estrelas." Isso é uma:', ['metáfora', 'onomatopeia', 'pergunta', 'negação'], 0, 'Compara os olhos com estrelas sem usar "como": metáfora.'],
  ['Sujeito', 'Em "Chegaram os novos uniformes", qual é o sujeito?', ['Chegaram', 'os novos uniformes', 'novos', 'não tem sujeito'], 1, 'Quem chegou? Os novos uniformes. O sujeito pode vir depois do verbo.'],
  ['Crase', 'Complete: "Vamos ___ praia no domingo."', ['a', 'à', 'há', 'ah'], 1, 'Vamos a (para) + a praia = vamos à praia.'],
  ['Há ou a', 'Complete: "Daqui ___ três dias começa o campeonato."', ['há', 'a', 'à', 'ah'], 1, 'Para tempo futuro usa-se "a": daqui a três dias.'],
  ['Mal ou mau', 'Complete: "Ele jogou ___ hoje."', ['mal', 'mau', 'maus', 'mão'], 0, '"Mal" é o contrário de "bem": jogou bem × jogou mal.'],
  ['Porque', 'Complete: "Não fui ao treino ___ estava doente."', ['por que', 'porque', 'porquê', 'por quê'], 1, 'Para explicar o motivo, usa-se "porque", junto e sem acento.'],
  ['Vocabulário', 'O que quer dizer "unânime"?', ['que todos concordam', 'que ninguém concorda', 'que é único', 'que é rápido'], 0, 'Uma decisão unânime é aquela em que todos concordam.'],
  ['Gêneros textuais', 'Um texto que conta um fato real e recente, com título e data, é:', ['uma notícia', 'uma fábula', 'um poema', 'uma receita'], 0, 'A notícia informa sobre fatos reais que aconteceram.'],
  ['Gêneros textuais', 'Um texto com versos e estrofes, que muitas vezes tem rimas, é:', ['um poema', 'uma notícia', 'um bilhete', 'uma receita'], 0, 'O poema é organizado em versos e estrofes.'],
  ['Pontuação', 'Para que serve o travessão (—) em um diálogo?', ['indicar a fala de um personagem', 'terminar uma pergunta', 'separar números', 'mostrar surpresa'], 0, 'O travessão marca o começo da fala de um personagem.'],
  ['Verbo', 'Qual é o infinitivo de "trouxe"?', ['trouxer', 'trazer', 'trazido', 'trazendo'], 1, '"Trouxe" vem do verbo "trazer".'],
  ['Palavras compostas', 'Qual palavra é formada pela junção de duas outras palavras?', ['passatempo', 'passado', 'passeio', 'passarinho'], 0, '"Passatempo" junta passa + tempo.'],
  ['Sentido figurado', '"Ela está com a cabeça nas nuvens." Isso quer dizer que ela está:', ['distraída', 'voando', 'muito alta', 'de chapéu'], 0, 'No sentido figurado, estar com a cabeça nas nuvens é estar distraído.'],
];

// ---------------------------------------------------------------------------
// MATEMÁTICA
// ---------------------------------------------------------------------------
const MT_FACIL: Row[] = [
  ['Adição', 'Quanto é 8 + 5?', ['12', '13', '14', '15'], 1, '8 + 5 = 13. Dica: 8 + 2 = 10, e faltam mais 3.'],
  ['Adição', 'Quanto é 20 + 30?', ['40', '50', '60', '23'], 1, '2 dezenas + 3 dezenas = 5 dezenas = 50.'],
  ['Subtração', 'Quanto é 10 − 4?', ['5', '6', '7', '4'], 1, '10 − 4 = 6.'],
  ['Subtração', 'Quanto é 50 − 20?', ['20', '30', '40', '70'], 1, '5 dezenas − 2 dezenas = 3 dezenas = 30.'],
  ['Multiplicação', 'Quanto é 3 × 4?', ['7', '12', '10', '14'], 1, '3 × 4 = 4 + 4 + 4 = 12.'],
  ['Multiplicação', 'Quanto é 10 × 5?', ['15', '50', '55', '105'], 1, 'Multiplicar por 10 é acrescentar um zero: 50.'],
  ['Divisão', 'Quanto é 12 ÷ 2?', ['5', '6', '8', '10'], 1, '12 ÷ 2 = 6, a metade de 12.'],
  ['Divisão', 'Quanto é 15 ÷ 5?', ['2', '3', '5', '10'], 1, '15 ÷ 5 = 3, porque 5 × 3 = 15.'],
  ['Dobro', 'Qual é o dobro de 9?', ['16', '18', '19', '27'], 1, '9 + 9 = 18.'],
  ['Metade', 'Qual é a metade de 30?', ['10', '15', '20', '60'], 1, '30 ÷ 2 = 15.'],
  ['Antecessor', 'Qual número vem logo antes de 50?', ['49', '51', '40', '45'], 0, '50 − 1 = 49.'],
  ['Geometria', 'Quantos lados tem um retângulo?', ['3', '4', '5', '6'], 1, 'O retângulo tem 4 lados: dois maiores e dois menores.'],
  ['Calendário', 'Quantos meses tem um ano?', ['10', '11', '12', '13'], 2, 'De janeiro a dezembro são 12 meses.'],
  ['Problema', 'Tenho 6 figurinhas e ganhei mais 7. Com quantas fiquei?', ['12', '13', '14', '1'], 1, '6 + 7 = 13 figurinhas.'],
  ['Dinheiro', 'Quantas moedas de R$ 1 são precisas para formar R$ 10?', ['5', '10', '100', '1'], 1, '10 moedas de 1 real = 10 reais.'],
];

const MT_MEDIO: Row[] = [
  ['Tabuada', 'Quanto é 6 × 7?', ['36', '42', '48', '49'], 1, '6 × 7 = 42.'],
  ['Tabuada', 'Quanto é 9 × 8?', ['63', '72', '81', '64'], 1, '9 × 8 = 72. Dica: 10 × 8 = 80, menos 8 = 72.'],
  ['Divisão', 'Quanto é 56 ÷ 7?', ['6', '7', '8', '9'], 2, '56 ÷ 7 = 8, porque 7 × 8 = 56.'],
  ['Adição', 'Quanto é 457 + 326?', ['773', '783', '793', '683'], 1, '7 + 6 = 13 (vai 1); 5 + 2 + 1 = 8; 4 + 3 = 7 → 783.'],
  ['Subtração', 'Quanto é 900 − 456?', ['444', '454', '544', '456'], 0, '900 − 456 = 444. Confira: 444 + 456 = 900.'],
  ['Frações', 'Quanto é 1/3 de 21?', ['3', '7', '6', '9'], 1, 'Um terço é dividir por 3: 21 ÷ 3 = 7.'],
  ['Frações', 'Uma barra de chocolate tem 10 pedaços. Comi 3. Que fração da barra eu comi?', ['3/7', '3/10', '7/10', '10/3'], 1, 'Comi 3 de 10 pedaços: 3/10.'],
  ['Medidas', 'Quantos metros há em 1 quilômetro?', ['10', '100', '1.000', '10.000'], 2, '1 km = 1.000 m.'],
  ['Medidas de tempo', 'Quantos dias tem um ano que não é bissexto?', ['360', '365', '366', '300'], 1, 'Um ano comum tem 365 dias. O bissexto tem 366.'],
  ['Medidas de tempo', 'Meia hora tem quantos minutos?', ['15', '30', '45', '50'], 1, 'Metade de 60 minutos = 30 minutos.'],
  ['Números romanos', 'Que número é o IX em algarismos romanos?', ['11', '9', '4', '6'], 1, 'I antes de X tira 1 de 10: 10 − 1 = 9.'],
  ['Sólidos', 'Qual sólido geométrico tem o formato de uma bola de futebol?', ['cubo', 'esfera', 'cilindro', 'pirâmide'], 1, 'A bola tem o formato de uma esfera.'],
  ['Problema', 'Um time fez 3 gols em cada um de 5 jogos. Quantos gols fez ao todo?', ['8', '15', '12', '35'], 1, '3 × 5 = 15 gols.'],
  ['Valor posicional', 'Quanto vale o algarismo 5 no número 4.523?', ['5', '50', '500', '5.000'], 2, 'O 5 está na casa das centenas: vale 500.'],
  ['Par e ímpar', 'Somando dois números ímpares, como 3 + 5, o resultado é sempre um número:', ['par', 'ímpar', 'zero', 'negativo'], 0, 'Ímpar + ímpar dá sempre par: 3 + 5 = 8, 7 + 9 = 16.'],
];

const MT_DIFICIL: Row[] = [
  ['Multiplicação', 'Quanto é 45 × 4?', ['160', '180', '190', '200'], 1, '45 × 4 = 40 × 4 + 5 × 4 = 160 + 20 = 180.'],
  ['Multiplicação', 'Quanto é 120 × 3?', ['340', '360', '380', '123'], 1, '100 × 3 + 20 × 3 = 300 + 60 = 360.'],
  ['Divisão', 'Quanto é 480 ÷ 6?', ['70', '80', '90', '86'], 1, '480 ÷ 6 = 80, porque 6 × 80 = 480.'],
  ['Divisão com resto', 'Quanto sobra (resto) ao dividir 50 por 7?', ['0', '1', '2', '3'], 1, '7 × 7 = 49, e 50 − 49 = 1.'],
  ['Decimais', 'Quanto é 3,4 − 1,2?', ['2,2', '2,6', '4,6', '1,2'], 0, '3,4 − 1,2 = 2,2.'],
  ['Dinheiro', 'Comprei 3 picolés de R$ 2,50. Quanto gastei?', ['R$ 5,00', 'R$ 7,50', 'R$ 7,00', 'R$ 6,50'], 1, '3 × 2,50 = 7,50 reais.'],
  ['Frações', 'Quanto é 5/6 − 2/6?', ['3/6', '7/6', '3/12', '2/6'], 0, 'Com o mesmo denominador, subtrai-se só o numerador: 5 − 2 = 3 → 3/6.'],
  ['Frações equivalentes', 'Qual fração vale o mesmo que 2/3?', ['4/6', '3/4', '2/6', '6/4'], 0, 'Multiplicando em cima e embaixo por 2: 2/3 = 4/6.'],
  ['Área', 'Qual é a área de um retângulo de 8 cm por 5 cm?', ['13 cm²', '26 cm²', '40 cm²', '45 cm²'], 2, 'Área = 8 × 5 = 40 cm².'],
  ['Perímetro', 'Qual é o perímetro de um retângulo de 8 cm por 5 cm?', ['13 cm', '26 cm', '40 cm', '18 cm'], 1, 'Perímetro = 8 + 5 + 8 + 5 = 26 cm.'],
  ['Expressões', 'Quanto é 6 × (2 + 3)?', ['15', '30', '17', '36'], 1, 'Primeiro o parêntese: 2 + 3 = 5. Depois 6 × 5 = 30.'],
  ['Medidas', 'Quantos gramas há em 2,5 kg?', ['250 g', '2.500 g', '25 g', '25.000 g'], 1, '1 kg = 1.000 g, então 2,5 kg = 2.500 g.'],
  ['Múltiplos', 'Qual destes números é múltiplo de 9?', ['48', '54', '64', '73'], 1, '54 = 9 × 6.'],
  ['Ângulos', 'Quantos graus tem uma volta completa?', ['90°', '180°', '270°', '360°'], 3, 'Uma volta inteira tem 360 graus.'],
  ['Problema', 'Um estádio tem 12.000 lugares e 9.450 estão ocupados. Quantos lugares estão vazios?', ['2.550', '3.550', '2.450', '1.550'], 0, '12.000 − 9.450 = 2.550 lugares.'],
];

const MT_DESAFIO: Row[] = [
  ['Porcentagem', 'Quanto é 20% de 150?', ['20', '30', '15', '75'], 1, '10% de 150 é 15; 20% é o dobro: 30.'],
  ['Porcentagem', 'Quanto é 75% de 40?', ['30', '10', '35', '25'], 0, '75% são três quartos: 40 ÷ 4 = 10, e 3 × 10 = 30.'],
  ['Porcentagem', 'Numa turma de 30 alunos, 10% faltaram. Quantos alunos faltaram?', ['3', '10', '1', '30'], 0, '10% de 30 = 30 ÷ 10 = 3.'],
  ['Frações', 'Quanto é 2/3 de 90?', ['30', '45', '60', '75'], 2, '90 ÷ 3 = 30 (um terço). Dois terços = 2 × 30 = 60.'],
  ['Média', 'Um jogador fez 2, 0, 4 e 2 gols em quatro jogos. Qual é a média de gols por jogo?', ['1', '2', '4', '8'], 1, '(2 + 0 + 4 + 2) ÷ 4 = 8 ÷ 4 = 2.'],
  ['Números primos', 'Quantos números primos existem de 1 a 10?', ['3', '4', '5', '6'], 1, 'São 2, 3, 5 e 7. O 1 não é primo.'],
  ['Divisibilidade', 'Qual destes números é divisível por 4?', ['18', '26', '36', '42'], 2, '36 ÷ 4 = 9, sem resto.'],
  ['Número desconhecido', 'Que número completa a conta: 7 × ? = 84', ['11', '12', '13', '14'], 1, '84 ÷ 7 = 12.'],
  ['Número desconhecido', 'Que número completa a conta: ? − 45 = 78', ['33', '113', '123', '133'], 2, '78 + 45 = 123. Confira: 123 − 45 = 78.'],
  ['Horas', 'Um filme de 1h40min começou às 19h30. A que horas terminou?', ['20h70', '21h10', '21h00', '20h10'], 1, '19h30 + 1h = 20h30. Mais 40 min = 21h10.'],
  ['Volume', 'Quantos litros cabem em uma caixa de 1 metro cúbico (1 m³)?', ['10', '100', '1.000', '10.000'], 2, '1 m³ = 1.000 litros.'],
  ['Sequências', 'Qual é o próximo número: 3, 7, 11, 15, …?', ['17', '18', '19', '20'], 2, 'A sequência aumenta de 4 em 4: 15 + 4 = 19.'],
  ['Raciocínio', 'Num torneio com 6 times, cada um joga uma vez contra cada outro. Quantos jogos acontecem?', ['12', '15', '18', '30'], 1, 'Cada time joga 5 vezes: 6 × 5 = 30, mas cada jogo foi contado duas vezes: 30 ÷ 2 = 15.'],
  ['Problema', 'Duas camisetas e um boné custam 110 moedas. Cada camiseta custa 40. Quanto custa o boné?', ['20', '30', '40', '70'], 1, '2 × 40 = 80. 110 − 80 = 30 moedas.'],
  ['Probabilidade', 'Ao jogar um dado comum, qual é a chance de sair o número 6?', ['1 em 2', '1 em 6', '1 em 3', '6 em 6'], 1, 'O dado tem 6 faces e só uma é o 6: 1 chance em 6.'],
];

// ---------------------------------------------------------------------------
// CIÊNCIAS
// ---------------------------------------------------------------------------
const CI_FACIL: Row[] = [
  ['Animais', 'Qual destes animais é um inseto?', ['aranha', 'formiga', 'minhoca', 'caracol'], 1, 'A formiga tem 6 patas: é inseto. A aranha tem 8.'],
  ['Animais', 'Onde vivem os peixes?', ['na água', 'no céu', 'debaixo da terra', 'nas árvores'], 0, 'Os peixes vivem em rios, lagos e mares.'],
  ['Animais', 'De qual animal vem o leite que costumamos beber?', ['vaca', 'galinha', 'peixe', 'sapo'], 0, 'A vaca é mamífera e produz leite.'],
  ['Plantas', 'Qual parte da planta fica embaixo da terra e a segura no chão?', ['flor', 'raiz', 'folha', 'fruto'], 1, 'A raiz prende a planta no solo.'],
  ['Sentidos', 'Com qual órgão nós enxergamos?', ['olhos', 'nariz', 'orelhas', 'boca'], 0, 'Os olhos são os órgãos da visão.'],
  ['Corpo humano', 'Para que servem os pulmões?', ['respirar', 'digerir', 'pensar', 'enxergar'], 0, 'Os pulmões recebem o ar que respiramos.'],
  ['Saúde', 'O que é importante beber várias vezes ao dia?', ['água', 'refrigerante', 'café', 'suco de caixinha'], 0, 'Beber água mantém o corpo hidratado.'],
  ['Saúde', 'Quantas horas de sono, mais ou menos, uma criança de 9 anos precisa por noite?', ['3 horas', '5 horas', 'de 9 a 12 horas', '20 horas'], 2, 'Crianças dessa idade precisam de 9 a 12 horas de sono para crescer e aprender bem.'],
  ['Estados da matéria', 'O vapor que sai da panela com água fervendo está no estado:', ['sólido', 'líquido', 'gasoso', 'nenhum'], 2, 'O vapor de água é água no estado gasoso.'],
  ['Universo', 'O que ilumina a Terra durante o dia?', ['a Lua', 'o Sol', 'as estrelas', 'os planetas'], 1, 'O Sol ilumina e aquece a Terra.'],
  ['Tempo', 'O que cai das nuvens quando chove?', ['areia', 'gotas de água', 'folhas', 'sal'], 1, 'A chuva é formada por gotas de água.'],
  ['Meio ambiente', 'Onde devemos jogar o lixo?', ['na rua', 'no rio', 'na lixeira', 'no mato'], 2, 'Lixo na lixeira evita sujeira, doenças e enchentes.'],
  ['Reciclagem', 'Na coleta seletiva, a lixeira vermelha é para:', ['papel', 'plástico', 'vidro', 'metal'], 1, 'Vermelho é plástico, azul é papel, verde é vidro e amarelo é metal.'],
  ['Materiais', 'Normalmente, qual destes objetos é feito de madeira?', ['lápis', 'garrafa PET', 'lata de refrigerante', 'copo de vidro'], 0, 'O lápis costuma ser feito de madeira com grafite dentro.'],
  ['Seres vivos', 'Qual destes NÃO é um ser vivo?', ['cachorro', 'flor', 'pedra', 'cogumelo'], 2, 'A pedra não nasce, não se alimenta e não se reproduz.'],
];

const CI_MEDIO: Row[] = [
  ['Animais', 'A baleia respira por:', ['brânquias', 'pulmões', 'pele', 'escamas'], 1, 'A baleia é mamífera e sobe à superfície para respirar com os pulmões.'],
  ['Animais', 'O morcego é um:', ['pássaro', 'mamífero', 'inseto', 'réptil'], 1, 'O morcego é o único mamífero que voa.'],
  ['Animais', 'Qual destas aves não voa?', ['pinguim', 'pombo', 'beija-flor', 'gavião'], 0, 'O pinguim não voa, mas nada muito bem.'],
  ['Alimentação', 'Animais que comem outros animais são chamados de:', ['herbívoros', 'carnívoros', 'onívoros', 'produtores'], 1, 'Carnívoros se alimentam de outros animais, como o leão.'],
  ['Plantas', 'Qual parte da planta costuma fazer a fotossíntese?', ['folha', 'raiz', 'semente', 'fruto'], 0, 'As folhas verdes captam a luz do Sol.'],
  ['Plantas', 'Como se chama o que as abelhas fazem ao levar o pólen de flor em flor?', ['polinização', 'evaporação', 'digestão', 'fotossíntese'], 0, 'A polinização ajuda as plantas a formar frutos e sementes.'],
  ['Ciclo da água', 'Quando a água das nuvens cai como chuva, chamamos de:', ['precipitação', 'evaporação', 'condensação', 'fusão'], 0, 'Precipitação é a água caindo das nuvens: chuva, granizo ou neve.'],
  ['Estados da matéria', 'A água virando gelo no congelador é chamada de:', ['fusão', 'solidificação', 'evaporação', 'condensação'], 1, 'Solidificação é a passagem do líquido para o sólido.'],
  ['Corpo humano', 'Qual órgão comanda o corpo e é onde pensamos?', ['coração', 'cérebro', 'estômago', 'pulmão'], 1, 'O cérebro controla o corpo, os pensamentos e as emoções.'],
  ['Digestão', 'Para onde vai o alimento logo depois de engolirmos?', ['para o pulmão', 'para o esôfago e o estômago', 'para o coração', 'para o cérebro'], 1, 'O esôfago leva o alimento da boca até o estômago.'],
  ['Saúde', 'Por que devemos usar protetor solar?', ['para proteger a pele dos raios do Sol', 'para ficar com fome', 'para crescer mais rápido', 'para não ter sede'], 0, 'O protetor protege a pele de queimaduras e doenças.'],
  ['Alimentação', 'Qual destes alimentos é rico em proteína?', ['feijão', 'bala', 'refrigerante', 'pirulito'], 0, 'O feijão tem proteína, ferro e fibras.'],
  ['Sistema Solar', 'Qual é o planeta mais quente do Sistema Solar?', ['Mercúrio', 'Vênus', 'Marte', 'Júpiter'], 1, 'Vênus é o mais quente: sua atmosfera grossa segura o calor, mesmo ele não sendo o mais perto do Sol.'],
  ['Materiais', 'Um ímã atrai uma régua de plástico?', ['sim, sempre', 'não, ímã não atrai plástico', 'só à noite', 'só se estiver molhada'], 1, 'Ímãs atraem alguns metais, como o ferro, mas não o plástico.'],
  ['Meio ambiente', 'O que acontece quando cortamos muitas árvores de uma floresta?', ['os animais perdem a casa', 'a chuva fica doce', 'o solo fica mais forte', 'nada muda'], 0, 'O desmatamento destrói a casa dos animais e empobrece o solo.'],
];

const CI_DIFICIL: Row[] = [
  ['Cadeia alimentar', 'Na cadeia "capim → coelho → raposa", o coelho é:', ['produtor', 'consumidor primário (herbívoro)', 'decompositor', 'o último consumidor'], 1, 'O coelho come o produtor (capim): é o consumidor primário.'],
  ['Corpo humano', 'Qual sistema do corpo leva o sangue para todos os órgãos?', ['circulatório', 'digestório', 'nervoso', 'esquelético'], 0, 'O sistema circulatório tem o coração e os vasos sanguíneos.'],
  ['Corpo humano', 'Qual é a principal função dos músculos?', ['permitir os movimentos', 'produzir urina', 'filtrar o ar', 'fazer a digestão'], 0, 'Os músculos se contraem e movem os ossos.'],
  ['Digestão', 'Onde acontece a maior parte da absorção dos nutrientes dos alimentos?', ['no intestino delgado', 'na boca', 'no pulmão', 'no rim'], 0, 'No intestino delgado, os nutrientes passam para o sangue.'],
  ['Saúde', 'Por que vacinar muita gente protege também quem não pode tomar vacina?', ['porque a doença circula menos', 'porque a vacina passa pelo ar', 'porque o Sol fica mais forte', 'porque ninguém mais fica doente'], 0, 'Com muita gente protegida, o micróbio tem menos chance de se espalhar.'],
  ['Saúde', 'Os micróbios que causam gripe podem passar de uma pessoa para outra pelo:', ['espirro e tosse', 'arco-íris', 'som', 'luz do Sol'], 0, 'Por isso devemos cobrir a boca ao tossir e lavar as mãos.'],
  ['Luz', 'Quando a luz bate em um espelho e volta, isso se chama:', ['reflexão', 'evaporação', 'condensação', 'fusão'], 0, 'O espelho reflete a luz, e assim vemos nossa imagem.'],
  ['Som', 'Por que não existe som no espaço?', ['porque lá não tem ar para o som viajar', 'porque é muito frio', 'porque é escuro', 'porque os planetas fazem silêncio'], 0, 'O som precisa de um meio (ar, água ou sólido) para viajar.'],
  ['Sistema Solar', 'Qual planeta é um gigante gasoso com uma grande tempestade chamada Grande Mancha Vermelha?', ['Júpiter', 'Marte', 'Vênus', 'Mercúrio'], 0, 'A Grande Mancha Vermelha de Júpiter é uma tempestade maior que a Terra.'],
  ['Lua', 'Por que vemos fases diferentes da Lua?', ['porque vemos partes diferentes da Lua iluminadas pelo Sol', 'porque a Lua muda de tamanho', 'porque as nuvens tampam a Lua', 'porque a Lua se apaga'], 0, 'Conforme a Lua gira em volta da Terra, vemos mais ou menos da parte iluminada.'],
  ['Terra', 'Qual é a camada mais interna da Terra?', ['núcleo', 'crosta', 'manto', 'atmosfera'], 0, 'O núcleo fica no centro da Terra e é muito quente.'],
  ['Solo', 'O que é a erosão?', ['o desgaste do solo pela água e pelo vento', 'o nascimento de plantas', 'o congelamento da água', 'a formação de nuvens'], 0, 'Sem plantas para proteger, a chuva e o vento levam o solo embora.'],
  ['Energia', 'O que faz uma placa solar?', ['transforma a luz do Sol em eletricidade', 'produz chuva', 'esfria a casa com gelo', 'guarda água'], 0, 'As placas solares geram energia elétrica com a luz do Sol.'],
  ['Biomas', 'Qual bioma brasileiro fica perto do litoral e foi muito desmatado desde a chegada dos portugueses?', ['Mata Atlântica', 'Caatinga', 'Pantanal', 'Pampa'], 0, 'Sobrou uma pequena parte da Mata Atlântica original.'],
  ['Água', 'Onde está a maior parte da água do planeta?', ['nos oceanos (água salgada)', 'nos rios', 'nas nuvens', 'nas geladeiras'], 0, 'Quase toda a água da Terra está nos oceanos, e é salgada.'],
];

const CI_DESAFIO: Row[] = [
  ['Biomas', 'Qual bioma brasileiro tem campos e é comum no Rio Grande do Sul?', ['Pampa', 'Amazônia', 'Caatinga', 'Pantanal'], 0, 'O Pampa tem campos com gramíneas, bons para a criação de gado.'],
  ['Biomas', 'Qual bioma brasileiro tem árvores de troncos tortos e é chamado de "berço das águas"?', ['Cerrado', 'Pampa', 'Mata Atlântica', 'Pantanal'], 0, 'No Cerrado nascem rios importantes do Brasil.'],
  ['Célula', 'Qual parte da célula guarda as informações genéticas (o DNA)?', ['núcleo', 'membrana', 'parede', 'cílio'], 0, 'O núcleo é o "centro de comando" da célula.'],
  ['Sangue', 'Qual é a função das plaquetas do sangue?', ['ajudar a fechar machucados (coagulação)', 'levar oxigênio', 'combater micróbios', 'produzir urina'], 0, 'As plaquetas formam uma "rolha" que estanca o sangramento.'],
  ['Sistema Solar', 'Quantas luas tem a Terra?', ['nenhuma', 'uma', 'duas', 'três'], 1, 'A Terra tem um único satélite natural: a Lua.'],
  ['Universo', 'Como se chama a galáxia onde fica o Sistema Solar?', ['Via Láctea', 'Andrômeda', 'Grande Nuvem', 'Sombrero'], 0, 'Vivemos na Via Láctea, uma galáxia com bilhões de estrelas.'],
  ['Instrumentos', 'Qual instrumento mede a temperatura?', ['termômetro', 'balança', 'régua', 'bússola'], 0, 'O termômetro mede a temperatura, como a febre.'],
  ['Instrumentos', 'Para que serve uma bússola?', ['mostrar a direção norte', 'medir a febre', 'pesar objetos', 'medir o tempo'], 0, 'A agulha da bússola é um ímã que aponta para o norte.'],
  ['Transformações', 'Quando queimamos papel, ele vira cinza e fumaça. Essa é uma transformação:', ['química (não volta a ser papel)', 'física (volta a ser papel)', 'que não muda nada', 'só de estado físico'], 0, 'Na transformação química surge uma substância nova e não dá para desfazer.'],
  ['Misturas', 'Água com açúcar bem misturado, em que não dá para ver o açúcar, é uma mistura:', ['homogênea', 'heterogênea', 'pura', 'sólida'], 0, 'Na mistura homogênea só vemos uma fase.'],
  ['Energia', 'Qual destas é uma fonte de energia não renovável?', ['petróleo', 'vento', 'Sol', 'água dos rios'], 0, 'O petróleo leva milhões de anos para se formar e pode acabar.'],
  ['Meio ambiente', 'O que é a camada de ozônio?', ['uma camada da atmosfera que filtra raios do Sol', 'um tipo de nuvem de chuva', 'o fundo do mar', 'uma camada de gelo'], 0, 'A camada de ozônio protege a Terra de parte dos raios ultravioleta.'],
  ['Eclipse', 'Um eclipse lunar acontece quando:', ['a Terra fica entre o Sol e a Lua', 'a Lua fica entre a Terra e o Sol', 'o Sol fica entre a Terra e a Lua', 'Marte tampa a Lua'], 0, 'A sombra da Terra cobre a Lua.'],
  ['Forças', 'Por que um paraquedas faz a pessoa descer devagar?', ['por causa da resistência do ar', 'porque tira a gravidade', 'porque é mais leve que o ar', 'porque o vento sempre sopra para cima'], 0, 'O tecido grande "segura" muito ar, que freia a queda.'],
  ['Animais', 'Animais que mantêm a temperatura do corpo sempre igual, como aves e mamíferos, são chamados de:', ['endotérmicos (de sangue quente)', 'ectotérmicos (de sangue frio)', 'invertebrados', 'anfíbios'], 0, 'O corpo deles produz calor e controla a própria temperatura.'],
];

export const EXTRA_QUESTIONS_2: Record<QuizSubject, Record<QuizLevel, Row[]>> = {
  portugues: { facil: spread(PT_FACIL, 1), medio: spread(PT_MEDIO, 2), dificil: spread(PT_DIFICIL, 3), desafio: spread(PT_DESAFIO, 0) },
  matematica: { facil: spread(MT_FACIL, 2), medio: spread(MT_MEDIO, 3), dificil: spread(MT_DIFICIL, 0), desafio: spread(MT_DESAFIO, 1) },
  ciencias: { facil: spread(CI_FACIL, 3), medio: spread(CI_MEDIO, 0), dificil: spread(CI_DIFICIL, 1), desafio: spread(CI_DESAFIO, 2) },
};
