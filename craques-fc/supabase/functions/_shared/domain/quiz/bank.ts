/**
 * Banco de perguntas do Quiz Escolar — 9 e 10 anos (4º/5º ano, referência BNCC).
 * Cada pergunta tem 4 alternativas, a resposta certa (índice) e uma explicação curta.
 *
 * ESTE ARQUIVO CONTÉM O GABARITO:
 * - modo online: vai apenas para o seed do banco (tabela quiz_questions, sem leitura pelo app)
 *   e é removido do bundle do navegador no build (ver services/local-backend.ts);
 * - modo demonstração: é carregado sob demanda no aparelho.
 *
 * Para adicionar perguntas: inclua aqui e rode `npm run seed:sql`.
 */
import type { QuizLevel, QuizQuestion, QuizSubject } from './questions.ts';

type Row = [topic: string, prompt: string, options: [string, string, string, string], answer: 0 | 1 | 2 | 3, explanation: string];

const LEVEL_CODE: Record<QuizLevel, string> = { facil: 'f', medio: 'm', dificil: 'd', desafio: 'x' };
const SUBJECT_CODE: Record<QuizSubject, string> = { portugues: 'pt', matematica: 'mt', ciencias: 'ci' };

function bank(subject: QuizSubject, level: QuizLevel, rows: Row[]): QuizQuestion[] {
  return rows.map(([topic, prompt, options, answer, explanation], i) => ({
    id: `${SUBJECT_CODE[subject]}-${LEVEL_CODE[level]}-${String(i + 1).padStart(2, '0')}`,
    subject,
    level,
    topic,
    prompt,
    options,
    answer,
    explanation,
  }));
}

// ---------------------------------------------------------------------------
// PORTUGUÊS
// ---------------------------------------------------------------------------
const PT_FACIL: Row[] = [
  ['Substantivo', 'Qual destas palavras é um substantivo (dá nome a uma coisa)?', ['correr', 'bonito', 'bola', 'depressa'], 2, '"Bola" dá nome a um objeto. "Correr" é verbo, "bonito" é adjetivo e "depressa" é advérbio.'],
  ['Plural', 'Qual é o plural de "pão"?', ['pãos', 'pães', 'pões', 'pãoes'], 1, 'O plural de "pão" é "pães", assim como "cão" vira "cães".'],
  ['Ortografia', 'Qual palavra está escrita corretamente?', ['chícara', 'xícara', 'xicra', 'chicara'], 1, 'Escreve-se "xícara", com X e acento no I.'],
  ['Antônimo', 'Qual é o contrário (antônimo) de "alegre"?', ['contente', 'feliz', 'triste', 'animado'], 2, 'Antônimo é a palavra de sentido oposto: alegre × triste.'],
  ['Sílabas', 'Quantas sílabas tem a palavra "futebol"?', ['2', '3', '4', '5'], 1, 'Fu-te-bol: são 3 sílabas.'],
  ['Sinônimo', 'Qual palavra tem o mesmo sentido (sinônimo) de "rápido"?', ['veloz', 'lento', 'calmo', 'pesado'], 0, 'Sinônimo é a palavra de sentido parecido: rápido = veloz.'],
  ['Pontuação', 'Qual sinal usamos no final de uma pergunta?', ['ponto final (.)', 'vírgula (,)', 'ponto de interrogação (?)', 'dois-pontos (:)'], 2, 'Perguntas terminam com o ponto de interrogação: "Vamos jogar?"'],
  ['Nome próprio', 'Qual destas palavras é um nome próprio?', ['escola', 'Maria', 'menina', 'cachorro'], 1, 'Nome próprio é o nome específico de uma pessoa, lugar ou animal, e começa com letra maiúscula.'],
];

const PT_MEDIO: Row[] = [
  ['Verbo', 'Na frase "Os jogadores correram muito", qual palavra é o verbo?', ['jogadores', 'correram', 'muito', 'os'], 1, 'Verbo indica ação: "correram".'],
  ['Adjetivo', 'Em "O goleiro alto defendeu o pênalti", qual palavra é o adjetivo?', ['goleiro', 'alto', 'defendeu', 'pênalti'], 1, 'Adjetivo dá uma característica ao substantivo: o goleiro é "alto".'],
  ['Tempo verbal', 'Qual frase está no tempo passado?', ['Eu jogo bola.', 'Eu jogarei bola.', 'Eu joguei bola ontem.', 'Eu vou jogar bola.'], 2, '"Joguei" mostra uma ação que já aconteceu (passado).'],
  ['Feminino', 'Qual é o feminino de "ator"?', ['atora', 'atriz', 'atoresa', 'atrice'], 1, 'O feminino de ator é atriz.'],
  ['Dígrafo', 'Qual palavra tem um dígrafo (duas letras que fazem um só som)?', ['chuva', 'prato', 'bola', 'mesa'], 0, 'Em "chuva", o CH forma um só som. É um dígrafo.'],
  ['Aumentativo', 'Qual é o aumentativo de "casa"?', ['casinha', 'casarão', 'caseiro', 'casal'], 1, 'Aumentativo indica algo grande: casa → casarão.'],
  ['Coletivo', 'Como se chama um grupo de lobos?', ['cardume', 'alcateia', 'rebanho', 'enxame'], 1, 'Alcateia é o coletivo de lobos. Cardume é de peixes, rebanho de ovelhas, enxame de abelhas.'],
  ['Mas ou mais', 'Complete: "Eu queria jogar, ___ estava chovendo."', ['mais', 'mas', 'más', 'mães'], 1, '"Mas" indica oposição (= porém). "Mais" indica quantidade.'],
];

const PT_DIFICIL: Row[] = [
  ['Tonicidade', 'A palavra "café" tem a sílaba mais forte na última sílaba. Ela é:', ['oxítona', 'paroxítona', 'proparoxítona', 'monossílaba'], 0, 'Oxítona é a palavra com a sílaba tônica na última sílaba: ca-FÉ.'],
  ['Tonicidade', 'Qual destas palavras é proparoxítona (sílaba forte na antepenúltima)?', ['cadeira', 'pássaro', 'jacaré', 'lápis'], 1, 'PÁS-sa-ro: a sílaba forte é a antepenúltima. Toda proparoxítona tem acento.'],
  ['Advérbio', 'Na frase "Ele chegou cedo", qual palavra é o advérbio?', ['Ele', 'chegou', 'cedo', 'nenhuma'], 2, '"Cedo" indica o tempo em que a ação aconteceu: é um advérbio de tempo.'],
  ['Onomatopeia', 'Qual destas palavras é uma onomatopeia (imita um som)?', ['relógio', 'tique-taque', 'hora', 'tempo'], 1, 'Onomatopeia imita sons, como "tique-taque", "au-au" e "pof".'],
  ['Pronome', 'Complete: "Pedro chutou a bola. ___ marcou um gol."', ['Ela', 'Nós', 'Ele', 'Eles'], 2, 'O pronome "Ele" substitui "Pedro" (masculino, singular).'],
  ['Expressões', 'O que significa a expressão "pisar na bola"?', ['chutar forte', 'cometer um erro', 'dançar', 'correr muito'], 1, '"Pisar na bola" é uma expressão popular que quer dizer errar ou falhar com alguém.'],
  ['Separação silábica', 'Qual é a separação correta de "pássaro"?', ['pá-ssa-ro', 'pás-sa-ro', 'pass-a-ro', 'pá-ss-a-ro'], 1, 'Na separação silábica, o SS se separa: pás-sa-ro.'],
  ['Concordância', 'Complete: "Os meninos ___ futebol todos os dias."', ['joga', 'jogam', 'jogamos', 'jogo'], 1, 'O verbo concorda com o sujeito: "os meninos" (eles) jogam.'],
];

const PT_DESAFIO: Row[] = [
  ['Acentuação', 'Qual palavra é acentuada pela mesma regra de "vocês" (oxítona terminada em -es)?', ['lâmpada', 'português', 'fácil', 'táxi'], 1, 'Por-tu-GUÊS e vo-CÊS são oxítonas terminadas em -es, por isso levam acento.'],
  ['Conjunção', 'Em "O time venceu, porém não convenceu", a palavra "porém" indica:', ['adição', 'oposição', 'explicação', 'conclusão'], 1, '"Porém" liga ideias contrárias, como "mas" e "contudo": é oposição.'],
  ['Figura de linguagem', '"O goleiro era uma muralha." Essa frase é um exemplo de:', ['metáfora', 'comparação', 'onomatopeia', 'rima'], 0, 'Metáfora compara sem usar "como". Se fosse "forte como uma muralha", seria comparação.'],
  ['Superlativo', 'Qual palavra quer dizer "muito feliz"?', ['felizão', 'felicíssimo', 'felizinho', 'felizmente'], 1, '"Felicíssimo" é o superlativo de feliz, ou seja, feliz ao máximo.'],
  ['Há ou A', 'Complete: "___ dois anos ela joga futebol."', ['A', 'À', 'Há', 'Ah'], 2, 'Para tempo que já passou, usa-se "há" (do verbo haver): "Há dois anos…"'],
  ['Discurso', 'O técnico disse: "— Vamos vencer!". Esse jeito de mostrar a fala é chamado de:', ['discurso direto', 'discurso indireto', 'legenda', 'poema'], 0, 'No discurso direto, a fala do personagem aparece do jeito que ele falou, com travessão ou aspas.'],
  ['Vocabulário', 'Depois do jogo, o atacante estava "exausto". Isso quer dizer que ele estava:', ['muito feliz', 'muito cansado', 'muito rápido', 'muito bravo'], 1, '"Exausto" significa extremamente cansado.'],
  ['Encontro vocálico', 'Em qual palavra as vogais em destaque ficam em sílabas separadas (hiato)?', ['s-AÚ-de', 'p-AI', 'b-OI', 'qu-A-tro'], 0, 'Sa-ú-de: o A e o U ficam em sílabas diferentes (hiato). Em "pai" e "boi" as vogais ficam juntas (ditongo).'],
];

// ---------------------------------------------------------------------------
// MATEMÁTICA
// ---------------------------------------------------------------------------
const MT_FACIL: Row[] = [
  ['Adição', 'Quanto é 7 + 8?', ['14', '15', '16', '13'], 1, '7 + 8 = 15. Dica: 7 + 3 = 10, e faltam mais 5.'],
  ['Subtração', 'Quanto é 12 − 5?', ['6', '8', '7', '5'], 2, '12 − 5 = 7. Confira: 7 + 5 = 12.'],
  ['Multiplicação', 'Quanto é 6 × 3?', ['18', '16', '9', '21'], 0, '6 × 3 = 6 + 6 + 6 = 18.'],
  ['Divisão', 'Quanto é 20 ÷ 4?', ['4', '6', '5', '8'], 2, '20 ÷ 4 = 5, porque 4 × 5 = 20.'],
  ['Problema', 'Cada time tem 11 jogadores em campo. Quantos jogadores há em campo com os dois times?', ['21', '22', '11', '20'], 1, '11 + 11 = 22 jogadores.'],
  ['Par e ímpar', 'Qual destes números é par?', ['13', '15', '14', '17'], 2, 'Números pares terminam em 0, 2, 4, 6 ou 8. O 14 é par.'],
  ['Geometria', 'Quantos lados tem um triângulo?', ['2', '3', '4', '5'], 1, 'Triângulo tem 3 lados (tri = três).'],
  ['Comparação', 'Qual é o maior número?', ['409', '490', '94', '449'], 1, 'Comparando as centenas e depois as dezenas: 490 é o maior.'],
];

const MT_MEDIO: Row[] = [
  ['Tabuada', 'Quanto é 9 × 7?', ['56', '63', '72', '61'], 1, '9 × 7 = 63. Dica: 10 × 7 = 70, menos 7 = 63.'],
  ['Divisão', 'Quanto é 144 ÷ 12?', ['11', '14', '12', '13'], 2, '144 ÷ 12 = 12, porque 12 × 12 = 144.'],
  ['Metade', 'Qual é a metade de 50?', ['20', '25', '30', '15'], 1, 'Metade é dividir por 2: 50 ÷ 2 = 25.'],
  ['Medidas de tempo', 'Um jogo de futebol tem 2 tempos de 45 minutos. Quantos minutos são ao todo?', ['80', '90', '100', '45'], 1, '45 + 45 = 90 minutos (sem contar acréscimos e intervalo).'],
  ['Medidas de tempo', 'Quantos minutos tem 1 hora?', ['100', '30', '60', '24'], 2, '1 hora = 60 minutos.'],
  ['Frações', 'Uma pizza foi cortada em 8 pedaços. Quantos pedaços são 3/4 da pizza?', ['3', '4', '6', '5'], 2, '8 ÷ 4 = 2 pedaços em cada quarto. 3 quartos = 3 × 2 = 6 pedaços.'],
  ['Problema', 'Ana tinha 250 moedas e ganhou mais 175. Com quantas ficou?', ['325', '425', '415', '375'], 1, '250 + 175 = 425 moedas.'],
  ['Medidas', 'Quantos centímetros tem 1 metro?', ['10', '1.000', '100', '50'], 2, '1 metro = 100 centímetros.'],
];

const MT_DIFICIL: Row[] = [
  ['Multiplicação', 'Quanto é 25 × 12?', ['250', '300', '320', '275'], 1, '25 × 12 = 25 × 10 + 25 × 2 = 250 + 50 = 300.'],
  ['Subtração', 'Quanto é 1.000 − 368?', ['632', '742', '672', '638'], 0, '1.000 − 368 = 632. Confira: 632 + 368 = 1.000.'],
  ['Problema', 'Um estádio tem 4 setores com 2.500 lugares cada. Quantos lugares tem ao todo?', ['8.000', '10.000', '12.500', '6.500'], 1, '4 × 2.500 = 10.000 lugares.'],
  ['Perímetro', 'Qual é o perímetro de um quadrado com lado de 9 cm?', ['18 cm', '81 cm', '36 cm', '27 cm'], 2, 'Perímetro é a soma dos lados: 4 × 9 = 36 cm.'],
  ['Área', 'Qual é a área de um retângulo com 6 m de comprimento e 4 m de largura?', ['20 m²', '24 m²', '10 m²', '28 m²'], 1, 'Área do retângulo = comprimento × largura = 6 × 4 = 24 m².'],
  ['Decimais', 'Quanto é 0,5 + 0,25?', ['0,30', '0,75', '0,7', '7,5'], 1, '0,50 + 0,25 = 0,75 (meio mais um quarto = três quartos).'],
  ['Frações equivalentes', 'Qual fração vale o mesmo que 1/2?', ['2/3', '4/8', '3/5', '1/4'], 1, '4/8 = 1/2, pois 4 é a metade de 8.'],
  ['Expressões', 'Quanto é 3 + 4 × 2?', ['14', '11', '10', '9'], 1, 'Primeiro a multiplicação: 4 × 2 = 8. Depois 3 + 8 = 11.'],
];

const MT_DESAFIO: Row[] = [
  ['Problema', 'Pedro marcou 3 gols por jogo durante 7 jogos e depois mais 5 gols. Quantos gols ele marcou?', ['21', '26', '15', '35'], 1, '3 × 7 = 21 e 21 + 5 = 26 gols.'],
  ['Divisão', 'Um pacote custa 1.250 moedas. Com 10.000 moedas, quantos pacotes dá para comprar?', ['6', '8', '10', '12'], 1, '10.000 ÷ 1.250 = 8 pacotes (8 × 1.250 = 10.000).'],
  ['Porcentagem', 'Quanto é 25% de 80?', ['25', '20', '40', '16'], 1, '25% é um quarto: 80 ÷ 4 = 20.'],
  ['Sequências', 'Qual é o próximo número: 2, 6, 18, 54, …?', ['108', '72', '162', '148'], 2, 'Cada número é o anterior vezes 3: 54 × 3 = 162.'],
  ['Perímetro', 'Um campo tem 100 m de comprimento e 70 m de largura. Qual é o perímetro?', ['170 m', '340 m', '7.000 m', '270 m'], 1, 'Perímetro = 100 + 70 + 100 + 70 = 340 m.'],
  ['Média', 'Um time marcou 6, 8 e 10 gols em três jogos. Qual é a média de gols por jogo?', ['7', '8', '9', '24'], 1, 'Média = soma ÷ quantidade: (6 + 8 + 10) ÷ 3 = 24 ÷ 3 = 8.'],
  ['Horas', 'Um jogo começou às 15h45 e durou 1h50min. A que horas terminou?', ['17h35', '16h35', '17h45', '17h15'], 0, '15h45 + 1h = 16h45. Mais 50 min = 17h35.'],
  ['Frações', 'Quanto é 2/5 de 150?', ['30', '50', '60', '75'], 2, '150 ÷ 5 = 30 (um quinto). Dois quintos = 2 × 30 = 60.'],
];

// ---------------------------------------------------------------------------
// CIÊNCIAS
// ---------------------------------------------------------------------------
const CI_FACIL: Row[] = [
  ['Corpo humano', 'Qual órgão bombeia o sangue pelo corpo?', ['pulmão', 'coração', 'estômago', 'cérebro'], 1, 'O coração é um músculo que bombeia o sangue para todo o corpo.'],
  ['Plantas', 'Do que as plantas precisam para produzir o próprio alimento?', ['luz do sol', 'escuridão', 'plástico', 'sal'], 0, 'As plantas usam luz do sol, água e ar para fabricar seu alimento.'],
  ['Animais', 'Qual destes animais é um mamífero?', ['tubarão', 'baleia', 'galinha', 'sapo'], 1, 'A baleia é mamífera: respira com pulmões e amamenta os filhotes. O tubarão é um peixe.'],
  ['Estados da matéria', 'Em qual estado físico está o gelo?', ['líquido', 'gasoso', 'sólido', 'nenhum'], 2, 'O gelo é água no estado sólido.'],
  ['Sentidos', 'Qual sentido usamos para ouvir?', ['visão', 'olfato', 'tato', 'audição'], 3, 'A audição é o sentido da escuta, e o órgão é a orelha.'],
  ['Universo', 'Como se chama o planeta onde vivemos?', ['Marte', 'Terra', 'Vênus', 'Lua'], 1, 'Vivemos no planeta Terra. A Lua é um satélite, não um planeta.'],
  ['Saúde', 'O que devemos fazer antes das refeições para evitar doenças?', ['lavar as mãos', 'correr', 'dormir', 'ver TV'], 0, 'Lavar as mãos com água e sabão remove a sujeira e os micróbios.'],
  ['Universo', 'O Sol é:', ['um planeta', 'uma estrela', 'uma lua', 'um cometa'], 1, 'O Sol é uma estrela, a mais próxima da Terra.'],
];

const CI_MEDIO: Row[] = [
  ['Insetos', 'Quantas patas tem um inseto?', ['4', '6', '8', '10'], 1, 'Insetos têm 6 patas. Aranhas têm 8 e não são insetos.'],
  ['Água', 'Ao nível do mar, a água ferve a quantos graus Celsius?', ['50 °C', '0 °C', '100 °C', '37 °C'], 2, 'A água ferve a 100 °C ao nível do mar e congela a 0 °C.'],
  ['Respiração', 'Qual gás do ar nós precisamos respirar para viver?', ['gás carbônico', 'oxigênio', 'hélio', 'fumaça'], 1, 'Respiramos o oxigênio e soltamos gás carbônico.'],
  ['Plantas', 'Qual parte da planta absorve a água do solo?', ['folha', 'flor', 'raiz', 'fruto'], 2, 'A raiz fixa a planta no solo e absorve água e sais minerais.'],
  ['Alimentação', 'Como se chamam os animais que comem somente plantas?', ['carnívoros', 'herbívoros', 'onívoros', 'insetívoros'], 1, 'Herbívoros comem plantas (ex.: vaca, coelho). Carnívoros comem carne.'],
  ['Movimentos da Terra', 'Quanto tempo a Terra leva para dar uma volta ao redor do Sol?', ['1 dia', '1 semana', '1 mês', '1 ano'], 3, 'A volta ao redor do Sol (translação) leva cerca de 365 dias, ou seja, 1 ano.'],
  ['Ciclo da água', 'Quando a água passa de líquida para gasosa, chamamos de:', ['evaporação', 'congelamento', 'derretimento', 'chuva'], 0, 'Evaporação é a passagem da água líquida para vapor.'],
  ['Corpo humano', 'Qual conjunto de ossos protege o cérebro?', ['costelas', 'crânio', 'coluna', 'fêmur'], 1, 'O crânio é a "caixa" de ossos que protege o cérebro.'],
];

const CI_DIFICIL: Row[] = [
  ['Plantas', 'Como se chama o processo em que as plantas produzem o próprio alimento usando a luz?', ['digestão', 'fotossíntese', 'respiração', 'evaporação'], 1, 'Fotossíntese: "foto" = luz e "síntese" = produção.'],
  ['Sistema Solar', 'Qual planeta é conhecido como "planeta vermelho"?', ['Júpiter', 'Vênus', 'Marte', 'Saturno'], 2, 'Marte parece vermelho por causa do ferro enferrujado em seu solo.'],
  ['Corpo humano', 'Quais órgãos fazem a troca de gases (entra oxigênio, sai gás carbônico)?', ['rins', 'pulmões', 'intestinos', 'ossos'], 1, 'Nos pulmões o oxigênio passa para o sangue e o gás carbônico sai.'],
  ['Movimentos da Terra', 'O dia e a noite acontecem por causa:', ['da rotação da Terra', 'da translação da Terra', 'das fases da Lua', 'das nuvens'], 0, 'A Terra gira em torno de si mesma (rotação) em 24 horas, e o lado virado para o Sol fica de dia.'],
  ['Forças', 'Qual força faz a bola cair de volta no chão depois de um chute para o alto?', ['magnetismo', 'gravidade', 'vento', 'atrito'], 1, 'A gravidade é a força que puxa tudo para o centro da Terra.'],
  ['Materiais', 'Um ímã atrai qual destes materiais?', ['madeira', 'plástico', 'ferro', 'vidro'], 2, 'Ímãs atraem metais como o ferro.'],
  ['Cadeia alimentar', 'Qual é a ordem correta de uma cadeia alimentar?', ['cobra → sapo → gafanhoto → capim', 'capim → gafanhoto → sapo → cobra', 'sapo → capim → cobra → gafanhoto', 'gafanhoto → cobra → capim → sapo'], 1, 'A cadeia começa pela planta (produtor): o gafanhoto come o capim, o sapo come o gafanhoto e a cobra come o sapo.'],
  ['Corpo humano', 'Qual é o maior órgão do corpo humano?', ['coração', 'fígado', 'pele', 'cérebro'], 2, 'A pele é o maior órgão do corpo e nos protege do ambiente.'],
];

const CI_DESAFIO: Row[] = [
  ['Sistema Solar', 'Quantos planetas existem no Sistema Solar?', ['7', '8', '9', '10'], 1, 'São 8 planetas: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno.'],
  ['Sistema Solar', 'Qual é o maior planeta do Sistema Solar?', ['Saturno', 'Terra', 'Júpiter', 'Netuno'], 2, 'Júpiter é o maior: caberiam mais de mil Terras dentro dele.'],
  ['Fotossíntese', 'Durante a fotossíntese, as plantas liberam qual gás para o ar?', ['gás carbônico', 'oxigênio', 'nitrogênio', 'hélio'], 1, 'As plantas absorvem gás carbônico e liberam oxigênio.'],
  ['Energia', 'Qual é o nome da energia produzida pela força do vento?', ['solar', 'eólica', 'hidrelétrica', 'nuclear'], 1, 'Energia eólica vem do vento, que gira as hélices dos aerogeradores.'],
  ['Terra', 'Como se chama a camada de gases que envolve a Terra?', ['litosfera', 'atmosfera', 'hidrosfera', 'estratosfera do Sol'], 1, 'A atmosfera é a camada de ar que envolve o planeta e nos protege.'],
  ['Misturas', 'Uma mistura de água e óleo, em que dá para ver as duas partes separadas, é chamada de:', ['homogênea', 'heterogênea', 'pura', 'gasosa'], 1, 'Na mistura heterogênea, dá para ver mais de uma fase. Água e óleo não se misturam.'],
  ['Lua', 'Aproximadamente, quanto tempo dura o ciclo completo das fases da Lua?', ['1 dia', '7 dias', 'cerca de 29 dias', '365 dias'], 2, 'O ciclo lunar (nova, crescente, cheia, minguante) dura cerca de 29 dias e meio.'],
  ['Circulação', 'Quais vasos levam o sangue do coração para o resto do corpo?', ['veias', 'artérias', 'nervos', 'músculos'], 1, 'Artérias levam o sangue do coração para o corpo. As veias trazem o sangue de volta.'],
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  ...bank('portugues', 'facil', PT_FACIL),
  ...bank('portugues', 'medio', PT_MEDIO),
  ...bank('portugues', 'dificil', PT_DIFICIL),
  ...bank('portugues', 'desafio', PT_DESAFIO),
  ...bank('matematica', 'facil', MT_FACIL),
  ...bank('matematica', 'medio', MT_MEDIO),
  ...bank('matematica', 'dificil', MT_DIFICIL),
  ...bank('matematica', 'desafio', MT_DESAFIO),
  ...bank('ciencias', 'facil', CI_FACIL),
  ...bank('ciencias', 'medio', CI_MEDIO),
  ...bank('ciencias', 'dificil', CI_DIFICIL),
  ...bank('ciencias', 'desafio', CI_DESAFIO),
];

