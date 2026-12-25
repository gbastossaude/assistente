/**
 * Perguntas extras do Quiz Escolar (9 e 10 anos, 4º/5º ano, referência BNCC).
 * Entram DEPOIS das perguntas originais de cada nível, para não mudar os ids já usados.
 * Formato: [tema, enunciado, 4 alternativas, índice da certa, explicação].
 */
import type { QuizLevel, QuizSubject } from './questions.ts';

export type Row = [topic: string, prompt: string, options: [string, string, string, string], answer: 0 | 1 | 2 | 3, explanation: string];

// ---------------------------------------------------------------------------
// PORTUGUÊS
// ---------------------------------------------------------------------------
const PT_FACIL: Row[] = [
  ['Alfabeto', 'Quantas letras tem o alfabeto da língua portuguesa?', ['23', '24', '26', '28'], 2, 'Com o novo acordo ortográfico, K, W e Y entraram no alfabeto: são 26 letras.'],
  ['Vogais', 'Quais são as vogais?', ['A, E, I, O, U', 'B, C, D, F, G', 'A, B, C, D, E', 'L, M, N, R, S'], 0, 'As vogais são A, E, I, O e U. As outras letras são consoantes.'],
  ['Ordem alfabética', 'Qual palavra vem primeiro na ordem alfabética?', ['gol', 'bola', 'time', 'apito'], 3, '"Apito" começa com A, que vem antes de B, G e T.'],
  ['Plural', 'Qual é o plural de "flor"?', ['flors', 'flores', 'floris', 'flôres'], 1, 'Palavras terminadas em R ganham "-es" no plural: flor → flores.'],
  ['Plural', 'Qual é o plural de "animal"?', ['animals', 'animales', 'animais', 'animaus'], 2, 'Palavras terminadas em -al trocam o L por "-is": animal → animais.'],
  ['Feminino', 'Qual é o feminino de "menino"?', ['menina', 'meninha', 'meniná', 'menine'], 0, 'O feminino de menino é menina: troca-se o O pelo A.'],
  ['Feminino', 'Qual é o feminino de "cavalo"?', ['cavala', 'égua', 'vaca', 'cabrita'], 1, 'O feminino de cavalo é égua. Algumas palavras mudam totalmente no feminino.'],
  ['Diminutivo', 'Qual é o diminutivo de "bola"?', ['bolão', 'bolinha', 'boleiro', 'bolada'], 1, 'Diminutivo indica algo pequeno: bola → bolinha.'],
  ['Antônimo', 'Qual é o contrário (antônimo) de "grande"?', ['enorme', 'alto', 'pequeno', 'largo'], 2, 'Grande × pequeno: palavras de sentido oposto.'],
  ['Antônimo', 'Qual é o contrário de "ganhar"?', ['vencer', 'perder', 'jogar', 'correr'], 1, 'Ganhar × perder. "Vencer" é sinônimo de ganhar.'],
  ['Sinônimo', 'Qual palavra tem o mesmo sentido de "bonito"?', ['feio', 'belo', 'triste', 'velho'], 1, 'Bonito = belo. "Feio" é o antônimo.'],
  ['Sílabas', 'Quantas sílabas tem a palavra "gol"?', ['1', '2', '3', '4'], 0, '"Gol" tem uma só sílaba: é uma palavra monossílaba.'],
  ['Sílabas', 'Quantas sílabas tem a palavra "camiseta"?', ['2', '3', '4', '5'], 2, 'Ca-mi-se-ta: são 4 sílabas.'],
  ['Letra maiúscula', 'Em qual frase as letras maiúsculas estão certas?', ['eu moro em recife.', 'Eu moro em Recife.', 'Eu Moro em recife.', 'eu moro em Recife.'], 1, 'Usamos maiúscula no começo da frase e em nomes próprios, como o nome de uma cidade.'],
  ['Ortografia', 'Qual é o jeito certo de escrever o lugar onde a gente mora?', ['caza', 'casa', 'kaza', 'cása'], 1, 'Escreve-se "casa": entre vogais, o S tem som de Z.'],
  ['Rima', 'Qual palavra rima com "chão"?', ['pé', 'mão', 'sol', 'mar'], 1, 'Chão e mão terminam com o mesmo som: "ão".'],
  ['Pontuação', 'Qual sinal usamos para mostrar surpresa ou alegria, como em "Que golaço"?', ['ponto de exclamação (!)', 'vírgula (,)', 'ponto final (.)', 'hífen (-)'], 0, 'O ponto de exclamação mostra emoção: "Que golaço!"'],
];

const PT_MEDIO: Row[] = [
  ['Verbo', 'Qual destas palavras é um verbo?', ['alegria', 'chutar', 'azul', 'campo'], 1, '"Chutar" indica uma ação, por isso é verbo.'],
  ['Adjetivo', 'Qual destas palavras é um adjetivo?', ['corajoso', 'coragem', 'correr', 'cadeira'], 0, '"Corajoso" dá uma qualidade a alguém. "Coragem" é substantivo.'],
  ['Coletivo', 'Como se chama um grupo de abelhas?', ['manada', 'enxame', 'cardume', 'bando'], 1, 'Enxame é o coletivo de abelhas.'],
  ['Coletivo', 'Como se chama um conjunto de livros organizados?', ['biblioteca', 'arquipélago', 'constelação', 'frota'], 0, 'Biblioteca é o coletivo de livros. Arquipélago é de ilhas, constelação de estrelas e frota de navios.'],
  ['Coletivo', 'Um grupo de estrelas é chamado de:', ['constelação', 'multidão', 'pomar', 'alcateia'], 0, 'Constelação é o coletivo de estrelas.'],
  ['Tempo verbal', 'Qual frase está no futuro?', ['Nós jogamos ontem.', 'Nós jogaremos amanhã.', 'Nós jogávamos sempre.', 'Nós estamos jogando.'], 1, '"Jogaremos" fala de algo que ainda vai acontecer.'],
  ['Feminino', 'Qual é o feminino de "rei"?', ['reia', 'rainha', 'reina', 'reiza'], 1, 'O feminino de rei é rainha.'],
  ['Plural', 'Qual é o plural de "cidadão"?', ['cidadões', 'cidadães', 'cidadãos', 'cidadãoes'], 2, 'O plural de cidadão é cidadãos, assim como irmão → irmãos.'],
  ['S ou SS', 'Complete: "A bola pa__ou pelo goleiro."', ['s', 'ss', 'ç', 'z'], 1, 'Escreve-se "passou", com SS, para ter o som de S entre vogais.'],
  ['Ç ou SS', 'Qual é a escrita correta do artista do circo que faz todo mundo rir?', ['palhaço', 'palhasso', 'palhaso', 'palhasço'], 0, 'Escreve-se "palhaço", com Ç.'],
  ['Diminutivo', 'Qual é o diminutivo de "pé"?', ['pezão', 'pezinho', 'pequeno', 'pezudo'], 1, 'Pé → pezinho. "Pezão" é o aumentativo.'],
  ['Sinônimo', 'Em "O time ficou contente com a vitória", qual palavra pode trocar "contente" sem mudar o sentido?', ['bravo', 'feliz', 'cansado', 'triste'], 1, 'Contente = feliz.'],
  ['Antônimo', 'Qual é o antônimo de "cedo"?', ['tarde', 'logo', 'hoje', 'agora'], 0, 'Cedo × tarde.'],
  ['Interpretação', '"Lucas guardou a chuteira na mochila." Onde está a chuteira?', ['no armário', 'na mochila', 'no campo', 'no pé'], 1, 'O texto diz que a chuteira foi guardada na mochila.'],
  ['Sujeito', 'Na frase "A torcida cantou o hino", quem cantou?', ['o hino', 'a torcida', 'cantou', 'ninguém'], 1, 'Quem pratica a ação é o sujeito: "a torcida".'],
  ['Sílaba tônica', 'Qual é a sílaba mais forte (tônica) da palavra "bola"?', ['bo', 'la', 'as duas', 'nenhuma'], 0, 'BO-la: a sílaba mais forte é "bo".'],
  ['Acentuação', 'Qual palavra está escrita SEM o acento que deveria ter?', ['mesa', 'arvore', 'casa', 'bola'], 1, 'O certo é "árvore", com acento: toda proparoxítona é acentuada.'],
];

const PT_DIFICIL: Row[] = [
  ['Tonicidade', 'A palavra "janela" (ja-NE-la) é:', ['oxítona', 'paroxítona', 'proparoxítona', 'monossílaba'], 1, 'A sílaba forte é a penúltima (NE): paroxítona.'],
  ['Tonicidade', 'Qual destas palavras é oxítona?', ['sofá', 'mesa', 'lâmpada', 'livro'], 0, 'So-FÁ: a sílaba forte é a última.'],
  ['Pronome', 'Na frase "Nós vencemos o jogo", qual palavra é um pronome pessoal?', ['Nós', 'vencemos', 'o', 'jogo'], 0, '"Nós" substitui o nome das pessoas que falam: é pronome pessoal.'],
  ['Advérbio', 'Em "O time jogou muito bem", a palavra "bem" indica:', ['lugar', 'tempo', 'modo', 'quantidade'], 2, '"Bem" mostra de que modo o time jogou: é advérbio de modo.'],
  ['Advérbio', 'Na frase "Amanhã tem treino", a palavra "amanhã" é um advérbio de:', ['lugar', 'tempo', 'modo', 'negação'], 1, '"Amanhã" indica quando: advérbio de tempo.'],
  ['Preposição', 'Complete: "O livro está ___ a mesa." (em cima dela)', ['sobre', 'sob', 'com', 'sem'], 0, '"Sobre" quer dizer em cima. "Sob" quer dizer embaixo.'],
  ['Conserto ou concerto', 'Qual frase usa a palavra "conserto" do jeito certo?', ['O conserto da bicicleta ficou pronto.', 'O conserto de piano foi lindo.', 'A orquestra fez um conserto.', 'Fui ao conserto no teatro.'], 0, '"Conserto" (com S) é reparo. "Concerto" (com C) é apresentação musical.'],
  ['Por que', 'Complete: "___ você chegou atrasado?"', ['Porque', 'Por que', 'Porquê', 'Por quê'], 1, 'No começo de uma pergunta usa-se "por que", separado e sem acento.'],
  ['Sufixo', 'O que o final "-eiro" indica em "sapateiro" e "padeiro"?', ['um lugar', 'uma profissão', 'uma cor', 'um tempo'], 1, 'O sufixo "-eiro" forma nomes de profissões: sapateiro, padeiro, pedreiro.'],
  ['Prefixo', 'O que o "in-" significa na palavra "infeliz"?', ['muito', 'de novo', 'negação (não)', 'antes'], 2, '"In-" dá ideia de negação: infeliz = não feliz.'],
  ['Prefixo', 'O que o prefixo "re-" significa em "refazer"?', ['fazer de novo', 'não fazer', 'fazer antes', 'fazer pouco'], 0, '"Re-" dá ideia de repetição: refazer = fazer de novo.'],
  ['Tipos de frase', 'Qual frase é exclamativa?', ['Que defesa incrível!', 'Você vai ao jogo?', 'O jogo é amanhã.', 'Não vou ao jogo.'], 0, 'A frase exclamativa mostra emoção e termina com ponto de exclamação.'],
  ['Concordância', 'Complete: "As meninas estavam ___ com o resultado."', ['animado', 'animada', 'animadas', 'animados'], 2, 'O adjetivo concorda com "as meninas": feminino e plural → animadas.'],
  ['Comparação', '"O Pedro é mais alto que o João." Essa frase faz uma:', ['comparação', 'pergunta', 'ordem', 'negação'], 0, '"Mais… que" compara duas pessoas.'],
  ['Interpretação', '"Choveu tanto que o jogo foi adiado." Por que o jogo foi adiado?', ['porque o time perdeu', 'por causa da chuva', 'porque o juiz faltou', 'porque era tarde'], 1, 'A frase diz que choveu tanto que o jogo precisou ser adiado.'],
  ['Encontro consonantal', 'Qual palavra tem duas consoantes juntas, na mesma sílaba, cada uma com seu som?', ['prato', 'carro', 'chave', 'massa'], 0, 'Em "pra-to", o P e o R fazem sons diferentes. RR, CH e SS são dígrafos (um som só).'],
  ['X ou CH', 'Quando o rio transborda depois de muita chuva, acontece uma:', ['enxente', 'enchente', 'inchente', 'enxchente'], 1, 'Escreve-se "enchente", com CH.'],
];

const PT_DESAFIO: Row[] = [
  ['Figura de linguagem', '"O goleiro voou como um pássaro." Essa frase é uma:', ['comparação', 'onomatopeia', 'rima', 'pergunta'], 0, 'A palavra "como" liga as duas coisas comparadas: é uma comparação.'],
  ['Figura de linguagem', '"O vento cantava na janela." Dar ações de gente a coisas ou animais chama-se:', ['personificação', 'rima', 'comparação', 'plural'], 0, 'O vento não canta de verdade: a frase dá a ele uma ação humana (personificação).'],
  ['Figura de linguagem', '"Já te falei um milhão de vezes!" é um exemplo de:', ['hipérbole (exagero)', 'onomatopeia', 'antônimo', 'diminutivo'], 0, 'Hipérbole é um exagero para dar mais força ao que se diz.'],
  ['Sujeito e predicado', 'Em "Os torcedores lotaram o estádio", qual é o predicado?', ['Os torcedores', 'lotaram o estádio', 'o estádio', 'Os'], 1, 'Predicado é o que se diz do sujeito: "lotaram o estádio".'],
  ['Concordância', 'Qual frase está correta?', ['Fazem dois anos que jogo.', 'Faz dois anos que jogo.', 'Fazem dois ano que jogo.', 'Faço dois anos que joga.'], 1, 'Quando indica tempo passado, o verbo "fazer" fica no singular: "Faz dois anos".'],
  ['Crase', 'Em qual frase o acento grave (crase) está correto?', ['Vou à escola.', 'Vou à pé.', 'Ela começou à correr.', 'Comprei à bola.'], 0, 'Vou a + a escola = vou à escola. Não há crase antes de palavra masculina ou de verbo.'],
  ['Mal ou mau', 'Complete: "O jogador estava de ___ humor."', ['mal', 'mau', 'maul', 'mão'], 1, '"Mau" é o contrário de "bom" (bom humor × mau humor). "Mal" é o contrário de "bem".'],
  ['Onde ou aonde', 'Complete: "___ você vai depois do treino?"', ['Onde', 'Aonde', 'Donde', 'Aondi'], 1, 'Com verbos de movimento, como "ir", usa-se "aonde": quem vai, vai a algum lugar.'],
  ['Vocabulário', 'Qual palavra tem o mesmo sentido de "efêmero"?', ['eterno', 'passageiro', 'enorme', 'pesado'], 1, 'Efêmero é aquilo que dura pouco: passageiro.'],
  ['Gêneros textuais', 'Um texto que ensina a fazer um bolo, com ingredientes e modo de preparo, é:', ['uma receita', 'uma notícia', 'um poema', 'uma fábula'], 0, 'A receita lista ingredientes e explica o passo a passo.'],
  ['Gêneros textuais', 'Uma história curta com animais que falam e uma lição de moral no final é:', ['uma notícia', 'uma fábula', 'uma receita', 'um bilhete'], 1, 'Fábulas, como "A cigarra e a formiga", terminam com uma moral.'],
  ['Pontuação', 'Para que serve a vírgula em "Pedro, venha aqui!"?', ['separar o nome de quem é chamado', 'terminar a frase', 'fazer uma pergunta', 'mostrar uma fala'], 0, 'O nome de quem é chamado (vocativo) fica separado por vírgula.'],
  ['Verbo', 'Qual é o infinitivo (a forma terminada em -ar, -er ou -ir) de "fizeram"?', ['fizer', 'fazer', 'fazerem', 'feito'], 1, '"Fizeram" vem do verbo "fazer".'],
  ['Palavras compostas', 'Qual destas é uma palavra composta?', ['guarda-chuva', 'chuva', 'chuvoso', 'chuvisco'], 0, '"Guarda-chuva" junta duas palavras: guarda + chuva.'],
  ['Sentido figurado', '"Ele tem um coração de ouro." Isso quer dizer que ele é:', ['rico', 'muito bondoso', 'doente', 'forte'], 1, 'No sentido figurado, "coração de ouro" é ser muito bom com os outros.'],
  ['Acentuação', 'Qual palavra está acentuada corretamente?', ['herói', 'heroi', 'héroi', 'heróí'], 0, 'Escreve-se "herói", com acento agudo no O.'],
  ['Pronome', 'Em "Ele me deu a bola", a palavra "me" se refere a:', ['quem está falando', 'com quem se fala', 'de quem se fala', 'a bola'], 0, '"Me" é a 1ª pessoa: a pessoa que fala recebeu a bola.'],
];

// ---------------------------------------------------------------------------
// MATEMÁTICA
// ---------------------------------------------------------------------------
const MT_FACIL: Row[] = [
  ['Adição', 'Quanto é 9 + 6?', ['14', '15', '16', '17'], 1, '9 + 6 = 15. Dica: 9 + 1 = 10, e faltam mais 5.'],
  ['Subtração', 'Quanto é 15 − 9?', ['5', '6', '7', '8'], 1, '15 − 9 = 6. Confira: 6 + 9 = 15.'],
  ['Multiplicação', 'Quanto é 5 × 4?', ['20', '9', '25', '15'], 0, '5 × 4 = 5 + 5 + 5 + 5 = 20.'],
  ['Multiplicação', 'Quanto é 2 × 8?', ['10', '14', '16', '18'], 2, '2 × 8 é o dobro de 8: 16.'],
  ['Divisão', 'Quanto é 18 ÷ 3?', ['5', '6', '7', '9'], 1, '18 ÷ 3 = 6, porque 3 × 6 = 18.'],
  ['Dobro', 'Qual é o dobro de 7?', ['12', '14', '16', '21'], 1, 'Dobro é duas vezes: 7 + 7 = 14.'],
  ['Metade', 'Qual é a metade de 16?', ['6', '7', '8', '9'], 2, 'Metade é dividir por 2: 16 ÷ 2 = 8.'],
  ['Dezenas', 'Quantas dezenas há em 50?', ['5', '50', '10', '15'], 0, 'Uma dezena é 10. 50 = 5 × 10, então são 5 dezenas.'],
  ['Valor posicional', 'No número 347, qual algarismo está na casa das dezenas?', ['3', '4', '7', '34'], 1, '347 = 3 centenas, 4 dezenas e 7 unidades.'],
  ['Geometria', 'Quantos lados tem um quadrado?', ['3', '4', '5', '6'], 1, 'O quadrado tem 4 lados do mesmo tamanho.'],
  ['Geometria', 'Qual figura não tem lados retos?', ['triângulo', 'quadrado', 'círculo', 'retângulo'], 2, 'O círculo é redondo: não tem lados nem cantos.'],
  ['Sucessor', 'Qual número vem logo depois de 99?', ['98', '100', '101', '90'], 1, '99 + 1 = 100.'],
  ['Dinheiro', 'Uma bala custa R$ 2. Quanto custam 4 balas?', ['R$ 6', 'R$ 8', 'R$ 4', 'R$ 10'], 1, '4 × 2 = 8 reais.'],
  ['Problema', 'Havia 10 bolas e 3 furaram. Quantas bolas boas sobraram?', ['7', '13', '6', '8'], 0, '10 − 3 = 7 bolas.'],
  ['Calendário', 'Quantos dias tem uma semana?', ['5', '6', '7', '10'], 2, 'Uma semana tem 7 dias, de domingo a sábado.'],
  ['Sequências', 'Qual é o próximo número: 2, 4, 6, 8, …?', ['9', '10', '12', '11'], 1, 'A sequência pula de 2 em 2: 8 + 2 = 10.'],
  ['Par e ímpar', 'Qual destes números é ímpar?', ['20', '32', '27', '46'], 2, 'Números ímpares terminam em 1, 3, 5, 7 ou 9. O 27 é ímpar.'],
];

const MT_MEDIO: Row[] = [
  ['Tabuada', 'Quanto é 8 × 6?', ['42', '46', '48', '56'], 2, '8 × 6 = 48. Dica: 8 × 5 = 40, mais 8 = 48.'],
  ['Tabuada', 'Quanto é 7 × 7?', ['49', '42', '56', '47'], 0, '7 × 7 = 49.'],
  ['Divisão', 'Quanto é 81 ÷ 9?', ['8', '9', '7', '11'], 1, '81 ÷ 9 = 9, porque 9 × 9 = 81.'],
  ['Adição', 'Quanto é 368 + 245?', ['513', '603', '613', '623'], 2, '368 + 245: 8 + 5 = 13 (vai 1), 6 + 4 + 1 = 11 (vai 1), 3 + 2 + 1 = 6 → 613.'],
  ['Subtração', 'Quanto é 500 − 175?', ['325', '335', '375', '425'], 0, '500 − 175 = 325. Confira: 325 + 175 = 500.'],
  ['Triplo', 'Qual é o triplo de 15?', ['30', '45', '35', '50'], 1, 'Triplo é três vezes: 3 × 15 = 45.'],
  ['Frações', 'Qual fração representa a metade de um inteiro?', ['1/3', '1/2', '2/1', '1/4'], 1, 'Metade é 1 parte de 2 partes iguais: 1/2.'],
  ['Frações', 'Quanto é 1/4 de 20?', ['4', '5', '10', '8'], 1, 'Para achar 1/4, divide-se por 4: 20 ÷ 4 = 5.'],
  ['Medidas', 'Quantos gramas tem 1 quilograma?', ['10', '100', '1.000', '10.000'], 2, '1 kg = 1.000 g.'],
  ['Medidas', 'Quantos mililitros há em 1 litro?', ['100', '500', '1.000', '10'], 2, '1 litro = 1.000 mililitros.'],
  ['Medidas de tempo', 'Quantas horas tem um dia?', ['12', '24', '48', '60'], 1, 'Um dia tem 24 horas.'],
  ['Sólidos', 'Quantas faces tem um cubo (como um dado)?', ['4', '6', '8', '12'], 1, 'O cubo tem 6 faces quadradas, como os 6 lados de um dado.'],
  ['Números romanos', 'Que número é o XII em algarismos romanos?', ['11', '12', '21', '7'], 1, 'X = 10 e II = 2: 10 + 2 = 12.'],
  ['Problema', 'Um álbum tem 6 páginas com 9 figurinhas em cada. Quantas figurinhas cabem?', ['45', '54', '56', '63'], 1, '6 × 9 = 54 figurinhas.'],
  ['Problema', 'Dividindo 36 figurinhas igualmente entre 4 amigos, quantas cada um recebe?', ['8', '9', '12', '6'], 1, '36 ÷ 4 = 9 figurinhas para cada um.'],
  ['Arredondamento', 'Arredondando 78 para a dezena mais próxima, temos:', ['70', '80', '75', '90'], 1, '78 está mais perto de 80 do que de 70.'],
  ['Ângulos', 'Um ângulo reto, como o canto de um caderno, mede:', ['45°', '90°', '180°', '360°'], 1, 'O ângulo reto mede 90 graus.'],
];

const MT_DIFICIL: Row[] = [
  ['Multiplicação', 'Quanto é 34 × 5?', ['150', '160', '170', '175'], 2, '34 × 5 = 30 × 5 + 4 × 5 = 150 + 20 = 170.'],
  ['Divisão', 'Quanto é 225 ÷ 5?', ['35', '45', '55', '40'], 1, '225 ÷ 5 = 45, porque 45 × 5 = 225.'],
  ['Divisão com resto', 'Quanto sobra (resto) ao dividir 29 por 4?', ['1', '2', '3', '0'], 0, '4 × 7 = 28, e 29 − 28 = 1. O resto é 1.'],
  ['Decimais', 'Quanto é 1,5 + 2,7?', ['3,12', '4,2', '4,12', '3,2'], 1, '1,5 + 2,7 = 4,2 (5 décimos + 7 décimos = 12 décimos = 1,2).'],
  ['Dinheiro', 'Um lanche custou R$ 7,50 e paguei com R$ 10,00. Quanto recebi de troco?', ['R$ 3,50', 'R$ 2,50', 'R$ 2,00', 'R$ 3,00'], 1, '10,00 − 7,50 = 2,50 reais.'],
  ['Frações', 'Quanto é 3/8 + 2/8?', ['5/16', '5/8', '6/8', '1/8'], 1, 'Com o mesmo denominador, soma-se só o numerador: 3 + 2 = 5 → 5/8.'],
  ['Comparação de frações', 'Qual destas frações é a maior?', ['1/2', '1/3', '1/4', '1/5'], 0, 'Dividindo uma pizza em menos pedaços, cada pedaço fica maior: 1/2 é a maior.'],
  ['Área', 'Qual é a área de um quadrado com lado de 7 cm?', ['28 cm²', '49 cm²', '14 cm²', '56 cm²'], 1, 'Área do quadrado = lado × lado: 7 × 7 = 49 cm².'],
  ['Perímetro', 'Qual é o perímetro de um triângulo com lados de 5 cm, 6 cm e 7 cm?', ['18 cm', '17 cm', '210 cm', '16 cm'], 0, 'Perímetro é a soma dos lados: 5 + 6 + 7 = 18 cm.'],
  ['Expressões', 'Quanto é (8 + 4) ÷ 3?', ['4', '9', '5', '12'], 0, 'Primeiro o parêntese: 8 + 4 = 12. Depois 12 ÷ 3 = 4.'],
  ['Expressões', 'Quanto é 20 − 2 × 5?', ['90', '10', '15', '8'], 1, 'Primeiro a multiplicação: 2 × 5 = 10. Depois 20 − 10 = 10.'],
  ['Medidas', 'Quantos metros há em 2,5 km?', ['250 m', '25 m', '2.500 m', '25.000 m'], 2, '1 km = 1.000 m, então 2,5 km = 2.500 m.'],
  ['Medidas de tempo', 'Quantos segundos há em 3 minutos?', ['120', '150', '180', '300'], 2, '1 minuto = 60 segundos: 3 × 60 = 180.'],
  ['Múltiplos', 'Qual destes números é múltiplo de 7?', ['27', '35', '45', '52'], 1, '35 = 7 × 5, então é múltiplo de 7.'],
  ['Sequências', 'Qual é o próximo número: 5, 10, 20, 40, …?', ['60', '80', '45', '100'], 1, 'Cada número é o dobro do anterior: 40 × 2 = 80.'],
  ['Números romanos', 'Quanto vale XL em algarismos romanos?', ['60', '40', '14', '90'], 1, 'X antes de L tira 10 de 50: 50 − 10 = 40.'],
  ['Problema', 'Cada ônibus leva 42 torcedores. Quantos ônibus são precisos para 210 torcedores?', ['4', '5', '6', '7'], 1, '210 ÷ 42 = 5 ônibus (5 × 42 = 210).'],
];

const MT_DESAFIO: Row[] = [
  ['Porcentagem', 'Quanto é 10% de 350?', ['3,5', '35', '350', '10'], 1, '10% é dividir por 10: 350 ÷ 10 = 35.'],
  ['Porcentagem', 'Quanto é 50% de 86?', ['43', '40', '36', '48'], 0, '50% é a metade: 86 ÷ 2 = 43.'],
  ['Porcentagem', 'Uma camisa custava 80 moedas e teve desconto de 25%. Quanto passou a custar?', ['55', '60', '65', '20'], 1, '25% de 80 é 20 (um quarto). 80 − 20 = 60 moedas.'],
  ['Frações', 'Quanto é 3/4 de 200?', ['100', '150', '175', '50'], 1, '200 ÷ 4 = 50 (um quarto). Três quartos = 3 × 50 = 150.'],
  ['Média', 'Um aluno tirou as notas 7, 8, 9 e 8. Qual é a média?', ['7', '8', '8,5', '32'], 1, 'Média = soma ÷ quantidade: (7 + 8 + 9 + 8) ÷ 4 = 32 ÷ 4 = 8.'],
  ['Divisibilidade', 'Qual destes números é divisível por 3?', ['124', '215', '171', '100'], 2, 'Um número é divisível por 3 quando a soma dos algarismos é: 1 + 7 + 1 = 9, que é divisível por 3.'],
  ['Números primos', 'Qual destes números é primo (só se divide por 1 e por ele mesmo)?', ['9', '15', '13', '21'], 2, '13 só se divide por 1 e por 13. 9 = 3 × 3, 15 = 3 × 5 e 21 = 3 × 7.'],
  ['Número desconhecido', 'Que número completa a conta: ? × 6 = 54', ['8', '9', '7', '6'], 1, '54 ÷ 6 = 9, então 9 × 6 = 54.'],
  ['Número desconhecido', 'Que número completa a conta: ? + 37 = 100', ['63', '73', '67', '53'], 0, '100 − 37 = 63. Confira: 63 + 37 = 100.'],
  ['Horas', 'Um treino começou às 8h20 e terminou às 10h05. Quanto tempo durou?', ['1h45min', '2h15min', '1h85min', '2h45min'], 0, 'De 8h20 até 10h20 seriam 2 horas. Como terminou às 10h05, são 15 minutos a menos: 1h45min.'],
  ['Área', 'Um campo retangular mede 100 m por 60 m. Qual é a área?', ['320 m²', '6.000 m²', '600 m²', '160 m²'], 1, 'Área = comprimento × largura: 100 × 60 = 6.000 m².'],
  ['Volume', 'Quantos cubinhos de 1 cm cabem numa caixa de 3 cm × 2 cm × 4 cm?', ['9', '24', '20', '12'], 1, 'Volume = 3 × 2 × 4 = 24 cubinhos.'],
  ['Sequências', 'Qual é o próximo número: 1, 4, 9, 16, 25, …?', ['30', '36', '35', '49'], 1, 'São os números vezes eles mesmos: 1×1, 2×2, 3×3, 4×4, 5×5… o próximo é 6 × 6 = 36.'],
  ['Raciocínio', 'Num torneio com 4 times, cada time joga uma vez contra cada um dos outros. Quantos jogos acontecem?', ['4', '6', '8', '12'], 1, 'Com os times A, B, C e D: AB, AC, AD, BC, BD e CD = 6 jogos.'],
  ['Problema', 'Lia tem o dobro das figurinhas de Davi. Juntos eles têm 36. Quantas figurinhas Lia tem?', ['12', '18', '24', '30'], 2, 'Davi tem 1 parte e Lia 2 partes: 3 partes = 36, então 1 parte = 12. Lia tem 2 × 12 = 24.'],
  ['Decimais', 'Quanto é 2,5 × 4?', ['8', '10', '6,5', '100'], 1, '2,5 × 4 = 2 × 4 + 0,5 × 4 = 8 + 2 = 10.'],
  ['Probabilidade', 'Num saco há 3 bolas azuis e 1 vermelha. Tirando uma sem olhar, qual cor tem mais chance de sair?', ['azul', 'vermelha', 'as duas têm a mesma chance', 'nenhuma das duas'], 0, 'Há mais bolas azuis (3 de 4), então a chance da azul é maior.'],
];

// ---------------------------------------------------------------------------
// CIÊNCIAS
// ---------------------------------------------------------------------------
const CI_FACIL: Row[] = [
  ['Animais', 'Qual destes animais tem penas?', ['cachorro', 'peixe', 'pato', 'gato'], 2, 'O pato é uma ave, e todas as aves têm penas.'],
  ['Animais', 'Qual destes animais vive na água e respira por brânquias?', ['peixe', 'vaca', 'cavalo', 'coelho'], 0, 'Os peixes respiram pelas brânquias, que tiram o oxigênio da água.'],
  ['Plantas', 'Qual parte da planta costuma guardar as sementes?', ['fruto', 'raiz', 'caule', 'folha'], 0, 'O fruto protege as sementes, como no caso da laranja e da melancia.'],
  ['Sentidos', 'Com qual órgão sentimos o cheiro das coisas?', ['olhos', 'nariz', 'orelhas', 'língua'], 1, 'O nariz é o órgão do olfato.'],
  ['Corpo humano', 'Para que servem principalmente os dentes?', ['mastigar os alimentos', 'ouvir', 'respirar', 'enxergar'], 0, 'Os dentes cortam e trituram os alimentos para facilitar a digestão.'],
  ['Saúde', 'Quando devemos escovar os dentes?', ['só no fim de semana', 'depois das refeições e antes de dormir', 'só quando doem', 'uma vez por mês'], 1, 'Escovar depois de comer e antes de dormir ajuda a evitar cáries.'],
  ['Estados da matéria', 'Em qual estado físico está a água que sai da torneira?', ['sólido', 'líquido', 'gasoso', 'nenhum'], 1, 'A água da torneira está no estado líquido.'],
  ['Universo', 'O que vemos no céu à noite que parece mudar de forma ao longo do mês?', ['o Sol', 'a Lua', 'as nuvens', 'o arco-íris'], 1, 'São as fases da Lua: nova, crescente, cheia e minguante.'],
  ['Reciclagem', 'Na coleta seletiva, a lixeira azul é para:', ['vidro', 'papel', 'metal', 'plástico'], 1, 'Azul é papel, vermelho é plástico, verde é vidro e amarelo é metal.'],
  ['Meio ambiente', 'Qual atitude ajuda a economizar água?', ['fechar a torneira ao escovar os dentes', 'tomar banhos bem longos', 'lavar a calçada com mangueira', 'deixar a torneira pingando'], 0, 'Fechar a torneira enquanto escova os dentes economiza muitos litros de água.'],
  ['Animais', 'Qual destes animais bota ovos?', ['vaca', 'tartaruga', 'cavalo', 'cachorro'], 1, 'A tartaruga é um réptil e bota ovos. Os outros são mamíferos.'],
  ['Plantas', 'Do que uma semente precisa para germinar (brotar)?', ['água', 'sal', 'areia seca', 'gelo'], 0, 'Com água (e temperatura boa), a semente acorda e começa a brotar.'],
  ['Sentidos', 'Com qual órgão sentimos o gosto dos alimentos?', ['pele', 'língua', 'nariz', 'olhos'], 1, 'A língua é o órgão do paladar.'],
  ['Luz', 'O que forma o arco-íris?', ['a luz do Sol passando pelas gotas de chuva', 'o vento', 'a Lua', 'a neve'], 0, 'As gotinhas de água separam a luz do Sol em várias cores.'],
  ['Materiais', 'Qual destes materiais é transparente (dá para ver através dele)?', ['madeira', 'vidro', 'pedra', 'papelão'], 1, 'A luz atravessa o vidro, por isso enxergamos através dele.'],
  ['Corpo humano', 'Todos os ossos do corpo juntos formam o:', ['esqueleto', 'sangue', 'estômago', 'cabelo'], 0, 'O esqueleto sustenta o corpo e protege órgãos.'],
  ['Seres vivos', 'Qual destes é um ser vivo?', ['pedra', 'árvore', 'água', 'cadeira'], 1, 'A árvore nasce, cresce, se alimenta, se reproduz e morre: é um ser vivo.'],
];

const CI_MEDIO: Row[] = [
  ['Animais', 'O sapo é um:', ['réptil', 'anfíbio', 'mamífero', 'peixe'], 1, 'O sapo é anfíbio: nasce na água (girino) e depois vive também na terra.'],
  ['Animais', 'A cobra é um:', ['réptil', 'anfíbio', 'inseto', 'ave'], 0, 'Cobras são répteis: têm escamas e a maioria bota ovos.'],
  ['Animais', 'Animais sem coluna vertebral, como a minhoca, são chamados de:', ['vertebrados', 'invertebrados', 'mamíferos', 'aves'], 1, 'Invertebrados não têm coluna vertebral: minhoca, insetos, polvo…'],
  ['Animais', 'Antes de virar borboleta, o inseto passa pela fase de:', ['girino', 'lagarta', 'filhote de ave', 'semente'], 1, 'A borboleta nasce do ovo como lagarta, faz o casulo e depois vira borboleta.'],
  ['Alimentação', 'Animais que comem carne e plantas, como o ser humano, são:', ['herbívoros', 'carnívoros', 'onívoros', 'produtores'], 2, 'Onívoros comem de tudo: plantas e carne.'],
  ['Plantas', 'Qual parte da planta leva a água da raiz até as folhas?', ['caule', 'flor', 'fruto', 'semente'], 0, 'O caule sustenta a planta e transporta água e nutrientes.'],
  ['Plantas', 'Qual é a principal função da flor?', ['reprodução', 'absorver água', 'fazer sombra', 'segurar a planta no chão'], 0, 'A flor participa da reprodução: depois dela vêm o fruto e as sementes.'],
  ['Ciclo da água', 'Quando o vapor de água esfria e vira gotinhas nas nuvens, chamamos de:', ['evaporação', 'condensação', 'fusão', 'solidificação'], 1, 'Condensação é a passagem do gasoso para o líquido.'],
  ['Estados da matéria', 'O gelo derretendo e virando água líquida é chamado de:', ['fusão', 'evaporação', 'condensação', 'solidificação'], 0, 'Fusão é a passagem do sólido para o líquido.'],
  ['Digestão', 'Onde começa a digestão dos alimentos?', ['na boca', 'no estômago', 'no intestino', 'no coração'], 0, 'A digestão começa na boca, com os dentes e a saliva.'],
  ['Corpo humano', 'Qual órgão filtra o sangue e produz a urina?', ['fígado', 'rins', 'pulmões', 'estômago'], 1, 'Os rins limpam o sangue e formam a urina.'],
  ['Saúde', 'Para que servem as vacinas?', ['proteger contra doenças', 'deixar a pessoa mais alta', 'matar a fome', 'substituir o sono'], 0, 'A vacina ensina o corpo a se defender de uma doença.'],
  ['Alimentação', 'Quais alimentos são ricos em vitaminas e fibras?', ['frutas e verduras', 'refrigerantes', 'balas', 'salgadinhos'], 0, 'Frutas, verduras e legumes têm vitaminas, minerais e fibras.'],
  ['Sistema Solar', 'Qual planeta fica mais perto do Sol?', ['Vênus', 'Terra', 'Mercúrio', 'Marte'], 2, 'A ordem a partir do Sol começa assim: Mercúrio, Vênus, Terra, Marte…'],
  ['Luz e som', 'Por que vemos o relâmpago antes de ouvir o trovão?', ['a luz é mais rápida que o som', 'o som é mais rápido que a luz', 'o trovão acontece antes', 'as nuvens seguram o som'], 0, 'Os dois acontecem juntos, mas a luz viaja muito mais rápido que o som.'],
  ['Materiais', 'Qual material conduz bem a eletricidade?', ['borracha', 'cobre (metal)', 'madeira seca', 'plástico'], 1, 'Metais como o cobre conduzem eletricidade. Por isso os fios são de cobre.'],
  ['Meio ambiente', 'O que é reciclar?', ['transformar materiais usados em produtos novos', 'jogar o lixo no rio', 'queimar o lixo', 'enterrar plástico'], 0, 'Reciclar reaproveita materiais e diminui o lixo.'],
];

const CI_DIFICIL: Row[] = [
  ['Cadeia alimentar', 'Na cadeia alimentar, as plantas são chamadas de:', ['produtores', 'consumidores', 'decompositores', 'predadores'], 0, 'As plantas produzem o próprio alimento com a luz do Sol: são produtoras.'],
  ['Cadeia alimentar', 'Fungos e bactérias que transformam restos de seres vivos em nutrientes para o solo são:', ['produtores', 'decompositores', 'herbívoros', 'carnívoros'], 1, 'Os decompositores "reciclam" a natureza, devolvendo nutrientes ao solo.'],
  ['Corpo humano', 'Qual sistema do corpo é formado pelo cérebro, pela medula e pelos nervos?', ['digestório', 'nervoso', 'respiratório', 'circulatório'], 1, 'O sistema nervoso comanda o corpo e recebe as informações dos sentidos.'],
  ['Digestão', 'Qual órgão produz a bile, que ajuda a digerir as gorduras?', ['fígado', 'pulmão', 'rim', 'coração'], 0, 'O fígado produz a bile e realiza muitas outras funções.'],
  ['Corpo humano', 'Quantos ossos tem, aproximadamente, o corpo de um adulto?', ['106', '206', '306', '56'], 1, 'Um adulto tem cerca de 206 ossos. O bebê nasce com mais, que depois se juntam.'],
  ['Saúde', 'A dengue é transmitida por:', ['um mosquito', 'água limpa', 'luz do Sol', 'vento'], 0, 'A dengue é transmitida pela picada do mosquito Aedes aegypti.'],
  ['Saúde', 'Qual atitude ajuda a combater o mosquito da dengue?', ['não deixar água parada', 'guardar pneus com água', 'encher vasos de plantas com água', 'deixar garrafas abertas no quintal'], 0, 'O mosquito coloca os ovos em água parada. Sem água parada, ele não se reproduz.'],
  ['Luz', 'Por que aparece a nossa sombra em um dia de sol?', ['nosso corpo bloqueia a luz', 'a luz atravessa o corpo', 'o chão produz a sombra', 'o vento desenha a sombra'], 0, 'O corpo é opaco: a luz não passa por ele e fica uma área escura atrás.'],
  ['Som', 'O som se espalha por meio de:', ['vibrações no ar, na água e nos sólidos', 'somente a luz', 'somente o espaço vazio', 'somente a água'], 0, 'O som é vibração e precisa de um meio para viajar. No espaço vazio, não há som.'],
  ['Sistema Solar', 'Qual planeta é famoso por ter anéis bem visíveis?', ['Marte', 'Saturno', 'Mercúrio', 'Vênus'], 1, 'Saturno tem anéis de gelo e rocha que dá para ver com um telescópio.'],
  ['Lua', 'A Lua brilha à noite porque:', ['reflete a luz do Sol', 'tem luz própria', 'é uma estrela', 'pega fogo'], 0, 'A Lua não tem luz própria: ela reflete a luz do Sol.'],
  ['Estações do ano', 'As estações do ano acontecem principalmente por causa:', ['da inclinação da Terra enquanto ela gira em volta do Sol', 'da distância da Lua', 'das nuvens', 'do vento'], 0, 'Como a Terra é inclinada, cada parte recebe mais ou menos luz do Sol ao longo do ano.'],
  ['Solo', 'Qual tipo de solo segura mais água?', ['arenoso', 'argiloso', 'pedregoso', 'areia de praia'], 1, 'O solo argiloso tem grãos bem pequenos e retém mais água. O arenoso deixa a água escorrer.'],
  ['Energia', 'A energia das usinas hidrelétricas vem:', ['da força da água', 'do vento', 'da luz do Sol', 'do carvão'], 0, 'A água em movimento gira as turbinas e gera eletricidade.'],
  ['Materiais', 'Qual destes materiais é um isolante elétrico (não deixa a eletricidade passar)?', ['ferro', 'cobre', 'borracha', 'alumínio'], 2, 'A borracha não conduz eletricidade. Por isso cobre os fios.'],
  ['Terra', 'Como se chama a camada da Terra onde pisamos, formada por rochas e solo?', ['crosta', 'núcleo', 'manto', 'atmosfera'], 0, 'A crosta é a camada mais externa. Abaixo dela ficam o manto e o núcleo.'],
  ['Biomas', 'Qual é o maior bioma brasileiro, com a maior floresta tropical do mundo?', ['Cerrado', 'Pantanal', 'Amazônia', 'Caatinga'], 2, 'A Amazônia ocupa cerca de metade do território do Brasil.'],
];

const CI_DESAFIO: Row[] = [
  ['Biomas', 'Qual bioma brasileiro tem clima seco e plantas como o mandacaru?', ['Amazônia', 'Caatinga', 'Mata Atlântica', 'Pampa'], 1, 'A Caatinga, no Nordeste, tem pouca chuva e plantas que guardam água, como os cactos.'],
  ['Biomas', 'Qual bioma brasileiro é a maior planície alagável do mundo?', ['Pantanal', 'Cerrado', 'Pampa', 'Caatinga'], 0, 'No Pantanal, grande parte da terra fica alagada na época das chuvas.'],
  ['Célula', 'Qual é a menor parte viva que forma todos os seres vivos?', ['célula', 'órgão', 'tecido', 'sistema'], 0, 'Todos os seres vivos são formados por células. Células formam tecidos, que formam órgãos.'],
  ['Sangue', 'As células do sangue que levam oxigênio para o corpo são:', ['glóbulos vermelhos (hemácias)', 'glóbulos brancos', 'plaquetas', 'neurônios'], 0, 'As hemácias levam o oxigênio dos pulmões para todo o corpo.'],
  ['Sangue', 'As células do sangue que defendem o corpo contra micróbios são:', ['hemácias', 'glóbulos brancos', 'plaquetas', 'ossos'], 1, 'Os glóbulos brancos são os "soldados" do corpo.'],
  ['Sistema Solar', 'Qual planeta fica mais longe do Sol?', ['Urano', 'Netuno', 'Saturno', 'Plutão'], 1, 'Netuno é o oitavo e último planeta. Plutão é considerado planeta-anão desde 2006.'],
  ['Movimentos da Terra', 'Quanto tempo a Terra leva para girar uma vez em torno de si mesma?', ['cerca de 24 horas', '1 semana', '1 mês', '365 dias'], 0, 'Esse giro (rotação) leva cerca de 24 horas e causa o dia e a noite.'],
  ['Luz', 'A luz do Sol leva mais ou menos quanto tempo para chegar à Terra?', ['8 segundos', '8 minutos', '8 horas', '8 dias'], 1, 'Mesmo viajando muito rápido, a luz leva cerca de 8 minutos para percorrer a distância do Sol até nós.'],
  ['Transformações', 'A ferrugem aparece quando o ferro entra em contato com:', ['água e oxigênio do ar', 'areia', 'luz da Lua', 'açúcar'], 0, 'O ferro reage com a umidade e o oxigênio e forma a ferrugem.'],
  ['Misturas', 'Qual processo separa a areia da água?', ['filtração', 'mistura', 'congelamento', 'agitação'], 0, 'Passando a mistura por um filtro, a areia fica presa e a água passa.'],
  ['Misturas', 'Como podemos separar o sal da água do mar?', ['por evaporação', 'por filtração', 'com um ímã', 'com uma peneira'], 0, 'Quando a água evapora, o sal fica. É assim que funcionam as salinas.'],
  ['Energia', 'Qual destas fontes de energia é renovável?', ['petróleo', 'carvão mineral', 'solar', 'gás natural'], 2, 'A energia solar não acaba. Petróleo, carvão e gás natural levam milhões de anos para se formar.'],
  ['Meio ambiente', 'O aumento de gás carbônico na atmosfera está ligado a qual problema?', ['aquecimento global', 'terremotos', 'marés', 'eclipses'], 0, 'O excesso de gás carbônico segura mais calor e esquenta o planeta.'],
  ['Eclipse', 'Um eclipse solar acontece quando:', ['a Lua passa entre a Terra e o Sol', 'a Terra passa entre o Sol e a Lua', 'o Sol se apaga', 'Marte tampa o Sol'], 0, 'A Lua fica na frente do Sol e faz sombra na Terra.'],
  ['Forças', 'Por que é mais fácil escorregar em um chão molhado?', ['há menos atrito', 'há mais gravidade', 'o chão fica mais duro', 'o ar empurra a pessoa'], 0, 'A água diminui o atrito entre o pé e o chão.'],
  ['Plantas', 'Por quais estruturas das folhas as plantas trocam gases com o ar?', ['estômatos', 'raízes', 'pétalas', 'sementes'], 0, 'Os estômatos são pequenos "poros" nas folhas que deixam entrar e sair gases.'],
  ['Animais', 'O sapo começa a vida na água, com cauda e sem patas. Essa fase se chama:', ['lagarta', 'girino', 'casulo', 'pupa'], 1, 'O girino vive na água e, com a metamorfose, ganha patas e perde a cauda.'],
];

/**
 * Espalha a resposta certa pelas 4 posições (A, B, C, D), girando as alternativas.
 * Assim a criança não aprende que "a certa costuma ser a B".
 */
export function spread(rows: Row[], salt: number): Row[] {
  return rows.map(([topic, prompt, options, answer, explanation], i) => {
    const target = (i + salt) % 4;
    const shift = (target - answer + 4) % 4;
    const rotated = options.map((_, k) => options[(k - shift + 4) % 4]!) as Row[2];
    return [topic, prompt, rotated, target as Row[3], explanation];
  });
}

export const EXTRA_QUESTIONS: Record<QuizSubject, Record<QuizLevel, Row[]>> = {
  portugues: { facil: spread(PT_FACIL, 0), medio: spread(PT_MEDIO, 1), dificil: spread(PT_DIFICIL, 2), desafio: spread(PT_DESAFIO, 3) },
  matematica: { facil: spread(MT_FACIL, 1), medio: spread(MT_MEDIO, 2), dificil: spread(MT_DIFICIL, 3), desafio: spread(MT_DESAFIO, 0) },
  ciencias: { facil: spread(CI_FACIL, 2), medio: spread(CI_MEDIO, 3), dificil: spread(CI_DIFICIL, 0), desafio: spread(CI_DESAFIO, 1) },
};
