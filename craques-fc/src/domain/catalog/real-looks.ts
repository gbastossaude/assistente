/**
 * APARÊNCIA DOS JOGADORES REAIS — desenhos do jogo, não retratos.
 *
 * Só escolhe traços simples (tom de pele, corte, cor do cabelo, barba e um acessório) para o
 * desenho lembrar o jogador. Nenhuma foto foi usada ou copiada. É uma aproximação: cortes mudam.
 *
 * Código de 4 ou 5 caracteres por jogador: PELE CABELO COR BARBA [ACESSÓRIO]
 *  pele    0 (mais clara) a 5 (mais escura)
 *  cabelo  a curto · b raspado · c cacheado · d moicano · e topete · f comprido · g careca
 *          h black power · i dreads · j careca com laterais · k coque · l comprido cacheado
 *          m "cascão" · n penteado para trás · o tranças · p topo cacheado, lateral raspada
 *  cor     0 preto · 1 castanho-escuro · 2 castanho-claro · 3 loiro · 4 ruivo · 5 platinado
 *  barba   0 sem · 1 rala · 2 cheia · 3 cavanhaque · 4 bigode
 *  acess.  F faixa · O óculos · C capacete · B boina · M máscara
 *
 * Quem não está aqui recebe uma aparência neutra (ver neutralLook).
 */
import type { AvatarExtra, AvatarLook } from '../types.ts';

const HAIR = 'abcdefghijklmnop';
const EXTRA: Record<string, AvatarExtra> = { F: 'faixa', O: 'oculos', C: 'capacete', B: 'boina', M: 'mascara' };

/** prefixo do id → "slug código, slug código…" */
const LOOKS: Record<string, string> = {
  'real-': `
    alisson-becker 1n12, thibaut-courtois 0e10, gianluigi-donnarumma 1e11, mike-maignan 4b02, ederson 1b02,
    emiliano-martinez 1a11, virgil-van-dijk 3k02, william-saliba 5b01, gabriel-magalhaes 4b01, ruben-dias 1a11,
    marquinhos 3a01, antonio-rudiger 5b02, eder-militao 4b01, josko-gvardiol 1a10, achraf-hakimi 3p01,
    trent-alexander-arnold 3a01, jules-kounde 4i01, nuno-mendes 4p00, theo-hernandez 1a32, alphonso-davies 5p00,
    rodri 1a10, declan-rice 0a11, bruno-guimaraes 2a01, aurelien-tchouameni 5b01, federico-valverde 1a20,
    pedri 1a10, joshua-kimmich 0a21, vitinha 1a10, bernardo-silva 1a12, frenkie-de-jong 0e30,
    jude-bellingham 3p00, jamal-musiala 3p00, florian-wirtz 0e20, kevin-de-bruyne 0a40, martin-degaard 0e30,
    cole-palmer 1b20, bruno-fernandes 1a11, phil-foden 0a20, lucas-paqueta 2a01, ousmane-dembele 5b00,
    lamine-yamal 3p00, mohamed-salah 3c02, bukayo-saka 5p00, raphinha 2a01, rodrygo 4b00,
    christian-pulisic 0a11, estevao 4p00, takefusa-kubo 1a00, vinicius-jr 5p00, khvicha-kvaratskhelia 1n12,
    luis-diaz 3p00, rafael-leao 4o01, son-heung-min 1e00, gabriel-martinelli 2a10, kaoru-mitoma 1a00,
    kylian-mbappe 4b00, erling-haaland 0k30, harry-kane 0a21, lautaro-martinez 2a01, julian-alvarez 1a10,
    alexander-isak 3p00, victor-osimhen 5p53M, viktor-gyokeres 0a21, darwin-nunez 2k01, endrick 4b00`,
  'lenda-real-': `
    gianluigi-buffon 1n11, iker-casillas 1a11, taffarel 1a20, marcos 1g03, franz-beckenbauer 0n10,
    paolo-maldini 1f10, franco-baresi 1a10, fabio-cannavaro 1b10, sergio-ramos 1a22, thiago-silva 3b00,
    carles-puyol 1l10, lucio 2a00, cafu 4b00, philipp-lahm 0a20, roberto-carlos 4g00, marcelo 3h01,
    sergio-busquets 1a11, falcao 1l20, dunga 1b20, claude-makelele 5b00, xavi 1a10, andres-iniesta 0j10,
    andrea-pirlo 1f12, luka-modric 0f20F, toni-kroos 0e30, steven-gerrard 0a10, frank-lampard 0a10,
    david-beckham 1n31, diego-maradona 2l00, zinedine-zidane 1j11, zico 1l20, michel-platini 1l10,
    ronaldinho 4l00F, kaka 1e10, socrates 1l02F, rivaldo 3b00, roberto-baggio 1k13, francesco-totti 1f21,
    rivelino 1f14, juan-roman-riquelme 2a00, lionel-messi 1a22, garrincha 3a00, jairzinho 4h00, luis-figo 2n00,
    arjen-robben 0j20, cristiano-ronaldo 2e00, neymar 2d31, franck-ribery 1b11, pele 5a00, ronaldo-nazario 3m00,
    johan-cruyff 0f20, alfredo-di-stefano 0j30, ferenc-puskas 0n00, romario 3b00, eusebio 4a00,
    marco-van-basten 0a20, gerd-muller 0f10, thierry-henry 4b01, robert-lewandowski 0a11, gabriel-batistuta 1f21,
    zlatan-ibrahimovic 1k13, luis-suarez 1a10, alessandro-del-piero 1a13, didier-drogba 5i03, george-weah 5b00,
    samuel-eto-o 5b00, hristo-stoichkov 1a10, raul 1a00, wayne-rooney 0a21, bebeto 1a00`,
  'real-mundo-': `
    jordan-pickford 0a30, john-stones 0a21, marc-guehi 5b01, ezri-konsa 4b01, reece-james 4b01,
    myles-lewis-skelly 4p00, elliot-anderson 0a20, adam-wharton 0a20, kobbie-mainoo 4p00, morgan-rogers 4p01,
    eberechi-eze 5p00, james-maddison 0a21, jack-grealish 0n21F, marcus-rashford 4p01, anthony-gordon 0b30,
    jarrod-bowen 0a21, ollie-watkins 4b01, unai-simon 1a11, david-raya 1a11, joan-garcia 1a10, pau-cubarsi 1a10,
    dean-huijsen 0e20, robin-le-normand 0a21, pedro-porro 1a12, marc-cucurella 1l12, alejandro-grimaldo 1a11,
    martin-zubimendi 1a11, gavi 1a10, fabian-ruiz 1a11, mikel-merino 0a11, fermin-lopez 0a20, dani-olmo 1a11,
    isco 1a12, nico-williams 5i00, alex-baena 1a11, ferran-torres 1a10, mikel-oyarzabal 1a11, alvaro-morata 1a11,
    ibrahima-konate 5o01, dayot-upamecano 5b01, lucas-hernandez 1a21, manu-kone 5p00, eduardo-camavinga 5i00,
    adrien-rabiot 1f11, warren-zaire-emery 5p00, rayan-cherki 2a01, michael-olise 3p00, desire-doue 4p00,
    bradley-barcola 4p00, kingsley-coman 4b00, marcus-thuram 5b03, hugo-ekitike 4p00, randal-kolo-muani 5b00,
    marc-andre-ter-stegen 0a31, jonathan-tah 4b01, nico-schlotterbeck 0e30, david-raum 0a31,
    aleksandar-pavlovic 0a10, leon-goretzka 0a11, kai-havertz 0e20, serge-gnabry 4b02, leroy-sane 3p01,
    karim-adeyemi 4o00, nick-woltemade 0e20, alessandro-bastoni 1e10, riccardo-calafiori 1f11F,
    giovanni-di-lorenzo 1a11, federico-dimarco 0a21, sandro-tonali 1f11, nicolo-barella 1a11, federico-chiesa 1a11,
    mateo-retegui 1a12, moise-kean 5b00, diogo-costa 1a10, goncalo-inacio 2a00, diogo-dalot 1a11, joao-cancelo 2a01,
    ruben-neves 1a12, joao-neves 1a10, joao-felix 1e10, pedro-neto 1a10, francisco-conceicao 1a10,
    goncalo-ramos 1a11, bart-verbruggen 0a30, micky-van-de-ven 0a30, jurrien-timber 4p00, nathan-ake 4i01,
    matthijs-de-ligt 0a30, denzel-dumfries 4b01, jeremie-frimpong 5i00, ryan-gravenberch 4p00,
    tijjani-reijnders 2a10, xavi-simons 3i00, cody-gakpo 4b00, donyell-malen 4b00, youri-tielemans 3p01,
    amadou-onana 5b01, jeremy-doku 5o00, leandro-trossard 0a11, charles-de-ketelaere 0e30, romelu-lukaku 5b01,
    jan-oblak 0a21, gregor-kobel 0a31, giorgi-mamardashvili 1a12, manuel-akanji 4b01, andrew-robertson 0a21,
    milan-skriniar 1a11, granit-xhaka 1a11, hakan-calhanoglu 1a12, scott-mctominay 0a10, mateo-kovacic 0a31,
    pierre-emile-h-jbjerg 1a11, dominik-szoboszlai 0e10, piotr-zielinski 0a20, christian-eriksen 0a31,
    arda-guler 1e10, kenan-y-ld-z 1e10, dejan-kulusevski 0a21, alexander-s-rloth 0k31, antonio-nusa 4p00,
    rasmus-h-jlund 0a30, benjamin-sesko 0a20, dusan-vlahovic 0a11, aleksandar-mitrovic 1a12, artem-dovbyk 0a21,
    patrik-schick 0e20,
    bento 1a11, lucas-beraldo 2a00, bremer 4b02, murillo 4b01, vanderson 4p00, yan-couto 2a00, douglas-santos 3b01,
    casemiro 2a01, fabinho 3b01, ederson 3b01, joao-gomes 3b01, andre 4b00, joelinton 4b02, savinho 3p00,
    antony 3b51, malcom 4b01, luiz-henrique 4p00, matheus-cunha 3a01, joao-pedro 3p00, igor-thiago 4b01,
    richarlison 2b50, gabriel-jesus 3b00, evanilson 3b01, cristian-romero 1a12, lisandro-martinez 1a11,
    nahuel-molina 1f10, nicolas-tagliafico 1a12, enzo-fernandez 1a11, alexis-mac-allister 0a41, rodrigo-de-paul 1a12,
    giovani-lo-celso 1n11, paulo-dybala 1e10, nico-paz 1a10, franco-mastantuono 1e10, alejandro-garnacho 1a31,
    ronald-araujo 3p01, jose-maria-gimenez 1a21, mathias-olivera 2a01, manuel-ugarte 1a11, rodrigo-bentancur 1a11,
    facundo-pellistri 1a10, daniel-munoz 2a01, jefferson-lerma 4o02, richard-rios 2k01, jhon-duran 5p00,
    luis-suarez 3a01, willian-pacho 5b00, piero-hincapie 3a01, pervis-estupinan 5b01, moises-caicedo 5b00,
    kendry-paez 4p00, miguel-almiron 2a00, julio-enciso 2p00, antonio-sanabria 1a11, yeferson-soteldo 3d01,
    antonee-robinson 4p01, sergino-dest 3p01, tyler-adams 4p01, weston-mckennie 4p03, timothy-weah 4i00,
    folarin-balogun 5p00, edson-alvarez 2a01, santiago-gimenez 1a21, raul-jimenez 2a01F, hirving-lozano 2a01,
    jonathan-david 5b00, tajon-buchanan 4p00, leon-bailey 4p01,
    yassine-bounou 1a11, andre-onana 5p01, edouard-mendy 5b01, kalidou-koulibaly 5b02, nayef-aguerd 2a02,
    noussair-mazraoui 2a01, sofyan-amrabat 2g02, azzedine-ounahi 3p01, brahim-diaz 2a01, hakim-ziyech 2a02,
    youssef-en-nesyri 3c01, pape-matar-sarr 5p00, sadio-mane 5d00, ismaila-sarr 5p00, nicolas-jackson 5p00,
    omar-marmoush 2p01, wilfred-ndidi 5b00, alex-iwobi 5i01, ademola-lookman 5p01, samuel-chukwueze 5i00,
    mohammed-kudus 5p01, antoine-semenyo 4o01, inaki-williams 5p02, franck-kessie 5b02, amad-diallo 4p00,
    simon-adingra 5p00, bryan-mbeumo 4p01, yves-bissouma 5p01, riyad-mahrez 2a01, rayan-ait-nouri 2p01,
    serhou-guirassy 5p02, yoane-wissa 4b01, edmond-tapsoba 5b00, ronwen-williams 3b01, zion-suzuki 4b00,
    takehiro-tomiyasu 1a00, ko-itakura 1e00, wataru-endo 1a01, daichi-kamada 1f00, takumi-minamino 1a20,
    ritsu-doan 1a30, ayase-ueda 1a01, kim-min-jae 1a00, lee-kang-in 1e00, hwang-hee-chan 1a00, mehdi-taremi 2a02,
    salem-al-dawsari 3c03, akram-afif 4p01, abdukodir-khusanov 1a00, mathew-ryan 0a32, chris-wood 0a32`,
  'lenda-mundo-': `
    lev-yashin 0a10B, manuel-neuer 0a30, peter-schmeichel 0a30, oliver-kahn 0n30, edwin-van-der-sar 0a20,
    petr-cech 0a10C, dida 4b00, julio-cesar 1a11, rogerio-ceni 1b10, hugo-lloris 1a10, jose-luis-chilavert 2a03,
    bobby-moore 0a30, alessandro-nesta 1f10, daniel-passarella 1a10, ronald-koeman 0a30, fernando-hierro 1a10,
    rio-ferdinand 4b01, nemanja-vidic 0a11, aldair 4a00, gerard-pique 1a21, giorgio-chiellini 1j11,
    diego-godin 1f11, david-luiz 2h21, carlos-alberto-torres 3a00, djalma-santos 5a00, javier-zanetti 1n10,
    lilian-thuram 4g00, maicon 4b00, jorginho 1a20, nilton-santos 2a00, junior 3h04, ashley-cole 4b00, branco 2c00,
    patrice-evra 5g00, jordi-alba 1a10, lothar-matthaus 0a20, didi 4a00, bobby-charlton 0j30, frank-rijkaard 3c00,
    patrick-vieira 5b00, roy-keane 0b12, n-golo-kante 5b00, xabi-alonso 0a41, javier-mascherano 1b13,
    gilberto-silva 4b00, edgar-davids 4i03O, clarence-seedorf 4o00, paul-scholes 0a40, pavel-nedved 0f30,
    bastian-schweinsteiger 0a30, yaya-toure 5b00, michael-ballack 0a10, juan-sebastian-veron 1g03,
    cesc-fabregas 1a11, paulinho 3b00, ruud-gullit 4i04, gheorghe-hagi 1a10, michael-laudrup 0a20, gerson 1j10,
    tostao 1a10, carlos-valderrama 2h34, alex 1a11, deco 1n10, rui-costa 1f10, wesley-sneijder 0b30,
    mesut-ozil 1e00, david-silva 1a11, jay-jay-okocha 5a00, thomas-muller 0a10, diego-ribas 1a11, george-best 0f11,
    gareth-bale 0k11, angel-di-maria 1a10, hidetoshi-nakata 1a20, ryan-giggs 1a00, eden-hazard 1a11, denilson 3p00,
    zagallo 1a10, alexis-sanchez 2a01, just-fontaine 1n00, karim-benzema 1b02, andriy-shevchenko 0e20,
    dennis-bergkamp 0a30, mario-kempes 1f20, kenny-dalglish 0a30, hugo-sanchez 2l00, careca 2c00, vava 2n00,
    leonidas-da-silva 5n04, roberto-dinamite 2c00, adriano 4b00, ivan-zamorano 2n00, sergio-aguero 2a00,
    carlos-tevez 2f00, diego-forlan 1f30, enzo-francescoli 1n00, radamel-falcao-garcia 2f01, david-villa 1a03,
    fernando-torres 0f30F, miroslav-klose 0a20, jurgen-klinsmann 0e30, alan-shearer 0a20, gary-lineker 0a10,
    michael-owen 0a20, robin-van-persie 0a10, ruud-van-nistelrooy 0a10, patrick-kluivert 4g00, filippo-inzaghi 1a00,
    christian-vieri 1n11, paolo-rossi 1a10, antoine-griezmann 1f31, olivier-giroud 1n12,
    pierre-emerick-aubameyang 4d01, jamie-vardy 0a20, edmundo 3a00, luis-fabiano 3b01, fred 1a04, keylor-navas 2a01,
    james-rodriguez 1a00`,
  'lenda-idolo-': `
    gilmar-dos-santos-neves 1n00, sepp-maier 0c10, dino-zoff 1n10, gordon-banks 0n10, fabien-barthez 1g00,
    david-seaman 0k14, claudio-bravo 2n11, guillermo-ochoa 2l10F, rene-higuita 3l04, samir-handanovic 1b11,
    wojciech-szczesny 0a10, tim-howard 3g02, zetti 1a10, gaetano-scirea 1a10, elias-figueroa 1f10,
    john-terry 0a20, marcel-desailly 5g00, laurent-blanc 0a10, pepe 3g01, raphael-varane 4p01,
    vincent-kompany 4b01, jaap-stam 0g00, bellini 1n10, luis-pereira 4h00, mats-hummels 1n11,
    leonardo-bonucci 1n12, sol-campbell 5b00, ricardo-carvalho 1a10, rafael-marquez 2f01, carlos-gamarra 2a00,
    juan 4b00, miranda 4b01, jan-vertonghen 0a11, diego-lugano 1f31, giuseppe-bergomi 1a14, dani-carvajal 1a12,
    giacinto-facchetti 1n10, paul-breitner 0h22, andreas-brehme 0n30, bixente-lizarazu 1b10, ze-roberto 4b00,
    filipe-luis 1n12, david-alaba 4b01, johan-neeskens 0f20, bernd-schuster 0f34, juninho-pernambucano 1a10,
    pep-guardiola 1a10, didier-deschamps 1a10, toninho-cerezo 3h04, clodoaldo 4a00, zito 1n00, mauro-silva 4b00,
    gennaro-gattuso 1f12, daniele-de-rossi 0a22, michael-essien 5b01, cesar-sampaio 4b00, diego-simeone 1a00,
    gary-medel 2d01, paul-pogba 5d51, ivan-rakitic 0a31, miralem-pjanic 1a11, marek-hamsik 0d11,
    freddy-rincon 5b00, hernanes 3b01, ramires 4b00, park-ji-sung 1a00, zizinho 3n00, gianni-rivera 1a10,
    ademir-da-guia 1a30, raymond-kopa 0a20, sandro-mazzola 1a14, rai 2c00, teofilo-cubillas 4h00,
    zbigniew-boniek 0a44, zvonimir-boban 0n10, gianfranco-zola 1f10, abedi-pele 5c00, djalminha 2a00, neto 1c10,
    marcelinho-carioca 3b00, marco-reus 0d31, pablo-aimar 1c10, alvaro-recoba 1f00, jari-litmanen 0f10,
    ariel-ortega 2a00, mario-gotze 0a20, juan-mata 0a22, tomas-rosicky 0f10, leonardo 1n10,
    cuauhtemoc-blanco 2a00, juninho-paulista 2a00, oscar 1a10, shinji-kagawa 1a20, keisuke-honda 1b30,
    landon-donovan 0j20, francisco-gento 1n00, stanley-matthews 0n20, robert-pires 1f13, eder 2c00, nani 4b01,
    dries-mertens 0a31, fredrik-ljungberg 0b30, ricardo-quaresma 2d02, willian 3h01, juan-cuadrado 5i01,
    ivan-perisic 0a11, dimitri-payet 3b01, harry-kewell 0f30, douglas-costa 4b51, joaquin 1a11,
    jefferson-farfan 5b00, xherdan-shaqiri 1b11, giuseppe-meazza 1n00, karl-heinz-rummenigge 0a30,
    sandor-kocsis 0n10, eric-cantona 1b11, kevin-keegan 0l10, luigi-riva 1n10, omar-sivori 1c00,
    oleg-blokhin 0a20, reinaldo 2h00, jean-pierre-papin 0a10, emilio-butragueno 0c30, ian-rush 0a14,
    alberto-spencer 5b00, hernan-crespo 1f10, davor-suker 0a10, henrik-larsson 3i30, rudi-voller 0c54,
    roger-milla 5b00, marcelo-salas 2a00, david-trezeguet 1b11, luca-toni 1n11, rabah-madjer 2c00, muller 3a00,
    evair 1a10, tulio-maravilha 2a00, marcio-amoroso 4b00, roberto-firmino 3k51, gonzalo-higuain 1b12,
    faustino-asprilla 5b00, mario-mandzukic 0a11, edin-dzeko 0a11, fernando-morientes 1a10, diego-costa 3a02,
    robbie-keane 0a10, nwankwo-kanu 5b00, dada-maravilha 4h00, jan-koller 0g00, tim-cahill 2a01,
    emmanuel-adebayor 5o01, javier-chicharito-hernandez 1a10, alexandre-pato 2a00, mario-balotelli 5d31,
    clint-dempsey 0b21`,
  'real-fla-': `
    agustin-rossi 1a11, matheus-cunha 2a00, leo-ortiz 1a11, leo-pereira 1n11, danilo 3b01, guillermo-varela 1a11,
    emerson-royal 4p01, alex-sandro 4b01, ayrton-lucas 3p01, jorginho 1a11, erick-pulgar 2a01, allan 2b02,
    evertton-araujo 4b00, nicolas-de-la-cruz 2a01, saul-niguez 1a11, giorgian-de-arrascaeta 1a11,
    jorge-carrascal 3p00, gonzalo-plata 4p00, luiz-araujo 3b01, michael 3b00, samuel-lino 3p00, bruno-henrique 4b01,
    everton-cebolinha 2b00, pedro 1a11, wallace-yan 4p00`,
  'real-pal-': `weverton 4b01, gustavo-gomez 2a01, murilo 4b00, joaquin-piquerez 1a11, andreas-pereira 1a11,
    raphael-veiga 1a11, mauricio 2a00, felipe-anderson 3a01, facundo-torres 1a10, ramon-sosa 2a00, vitor-roque 3b00,
    jose-manuel-lopez 1f11`,
  'real-bot-': `john 4b00, alexander-barboza 1k12, alex-telles 1a11, marlon-freitas 3b01, jefferson-savarino 2a01, arthur-cabral 2a02`,
  'real-flu-': `fabio 2b01, samuel-xavier 3b01, martinelli 3b00, paulo-henrique-ganso 2a01, kevin-serna 5p00, keno 4b00, german-cano 1b11`,
  'real-vas-': `leo-jardim 1a12, lucas-piton 1a11, philippe-coutinho 2a01, rayan 4p00, pablo-vegetti 1b12`,
  'real-sao-': `rafael 1a11, robert-arboleda 5b01, lucas-moura 3b00, luciano 3b01, jonathan-calleri 1a12`,
  'real-cor-': `hugo-souza 4p01, andre-carrillo 4b01, rodrigo-garro 1a31, angel-romero 2a01, memphis-depay 3p02F, yuri-alberto 2a01`,
  'real-san-': `gabriel-brazao 1a11, ze-rafael 2a01, willian-arao 3b02, guilherme 3b00, tiquinho-soares 4b02`,
  'real-gre-': `tiago-volpi 1a11, walter-kannemann 1f32, mathias-villasanti 2a01, arthur-melo 2a01, martin-braithwaite 3b02, carlos-vinicius 4b01`,
  'real-int-': `sergio-rochet 1a12, gabriel-mercado 1a12, alan-patrick 2a01, enner-valencia 5b01, rafael-santos-borre 2a01`,
  'real-cam-': `everson 2b03, guilherme-arana 3b01, gustavo-scarpa 1a12, bernard 1b10, dudu 3b00, hulk 2a02`,
  'real-cru-': `cassio 1n12, fabricio-bruno 3b02, william 4p01, fagner 3b01, lucas-silva 2a01, matheus-pereira 3p01, kaio-jorge 3a00, gabriel-barbosa 2b31`,
  'real-bah-': `jean-lucas 4b00, everton-ribeiro 3b01, willian-jose 4b01`,
  'real-for-': `marinho 3b01, tomas-pochettino 1a11, juan-martin-lucero 1a12`,
  'real-riv-': `franco-armani 1b11, lucas-martinez-quarta 1a11, gonzalo-montiel 2a01, marcos-acuna 1b12, enzo-perez 1b12,
    juan-fernando-quintero 2a01, miguel-borja 4b01, sebastian-driussi 1a11`,
  'real-boc-': `leandro-paredes 1a11, ander-herrera 0a21, exequiel-zeballos 2a00, miguel-merentiel 1a12, edinson-cavani 2f01`,
  'real-rac-': `adrian-martinez 2a01`,
  'real-est-': `fernando-muslera 1a11`,
  'real-nac-': `nicolas-lodeiro 1a10`,
  'real-ldu-': `alexander-dominguez 4b00`,
  'real-ncl-': `david-ospina 2a01, edwin-cardona 3a01, alfredo-morelos 4b01`,
  'real-col-': `esteban-pavez 2a01, arturo-vidal 2d03`,
};

type RealLook = Omit<AvatarLook, 'kit'>;

function parse(code: string): RealLook {
  const m = /^([0-5])([a-p])([0-5])([0-4])([FOCBM])?$/.exec(code);
  if (!m) throw new Error(`Aparência inválida: ${code}`);
  return { skin: Number(m[1]), hair: HAIR.indexOf(m[2]!), hairColor: Number(m[3]), beard: Number(m[4]), ...(m[5] ? { extra: EXTRA[m[5]]! } : {}) };
}

/** id do jogador → aparência definida à mão */
export const REAL_LOOKS: ReadonlyMap<string, RealLook> = new Map(
  Object.entries(LOOKS).flatMap(([prefix, list]) =>
    list
      .trim()
      .split(/\s*,\s*/)
      .map((entry): [string, RealLook] => {
        const [slug, code] = entry.split(' ');
        return [prefix + slug!, parse(code!)];
      }),
  ),
);

/** Sem aparência definida: algo discreto (corte simples, cabelo escuro) em vez de traços sorteados que não combinam. */
export function neutralLook(random: AvatarLook): AvatarLook {
  return { skin: 1 + (random.skin % 3), hair: [0, 1, 0, 1, 4, 0, 1][random.hair % 7]!, hairColor: random.hairColor % 2, beard: random.beard, kit: random.kit };
}
