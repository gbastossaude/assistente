/**
 * Testes ponta a ponta (navegador real, celular Pixel 7) no build de produção (dados locais).
 *   npm run test:e2e
 */
import { expect, test, type Page } from '@playwright/test';
import { QUIZ_QUESTIONS } from '../../src/domain/quiz/bank.ts';

async function onboarding(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.locator('input[type=password]').nth(0).fill('2468');
  await page.locator('input[type=password]').nth(1).fill('2468');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByPlaceholder('Ex.: Professor Gui').fill('Gui');
  await page.getByRole('button', { name: 'Fundar clube' }).click();
  await expect(page.getByText('Técnico Gui')).toBeVisible();
}

const balance = async (page: Page) => {
  const label = await page.getByRole('link', { name: /^Carteira: \d+ moedas$/ }).getAttribute('aria-label');
  return Number(label!.replace(/\D/g, ''));
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
});

test('cadastro: responsável cria PIN e a criança funda o clube com 20.000 moedas', async ({ page }) => {
  await onboarding(page);
  expect(await balance(page)).toBe(20000);
  await expect(page.getByText(/Progresso salvo neste aparelho/)).toBeVisible();
  // progresso salvo (autosave) após recarregar
  await page.reload();
  await expect(page.getByText('Técnico Gui')).toBeVisible();
});

test('mercado: contratar desconta o saldo e vender devolve parte do valor', async ({ page }) => {
  await onboarding(page);
  await page.goto('/mercado');
  await page.getByRole('checkbox', { name: /Posso pagar/ }).check();
  await page.getByRole('combobox', { name: 'Ordenar' }).selectOption('preco-asc');
  await page.getByRole('button', { name: /^Ver$/ }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Contratar' }).click();
  await expect(page.getByText(/contratado!/)).toBeVisible();
  const afterBuy = await balance(page);
  expect(afterBuy).toBeLessThan(20000);
  await page.getByRole('button', { name: 'Vender', exact: true }).first().click(); // aba
  await page.getByRole('button', { name: 'Vender', exact: true }).nth(1).click(); // 1º jogador vendável
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Venda concluída!')).toBeVisible();
  expect(await balance(page)).toBeGreaterThan(afterBuy);
});

test('mercado: Messi, Suárez e outros famosos aparecem em destaque e na busca', async ({ page }) => {
  await onboarding(page);
  await page.goto('/mercado');
  await expect(page.getByTestId('famous')).toContainText('Lionel Messi');
  await expect(page.getByTestId('famous')).toContainText('Luis Suárez');
  const search = page.getByRole('textbox', { name: 'Buscar jogador pelo nome' });
  await search.fill('messi');
  await expect(page.getByTestId('famous')).toHaveCount(0);
  await page.getByRole('listitem').filter({ hasText: 'Lionel Messi' }).getByRole('button', { name: /Lionel Messi.*Lendas Reais/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Contratação' });
  await expect(sheet).toContainText('Lenda do futebol');
  await expect(sheet.getByRole('button', { name: 'Sem saldo' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await search.fill('cantona');
  await expect(page.getByRole('listitem').filter({ hasText: 'Eric Cantona' })).toBeVisible();
});

test('pacote de boas-vindas: abre com animação e as cartas vão para o álbum', async ({ page }) => {
  await onboarding(page);
  await page.goto('/album?aba=pacotes');
  await page.getByRole('button', { name: 'Abrir' }).first().click();
  await page.getByRole('button', { name: 'Toque para abrir o pacote' }).click({ force: true });
  for (let i = 0; i < 10 && !(await page.getByText('Pacote aberto!').count()); i++) {
    await page.getByRole('button', { name: /Próxima carta|Ver todas/ }).click({ force: true, timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(600);
  }
  await expect(page.getByText('Pacote aberto!')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.goto('/album');
  await expect(page.getByText(/4\s*\/\s*\d+|figurinhas/).first()).toBeVisible();
});

/** Joga uma rodada do quiz (já na 1ª pergunta) errando as perguntas indicadas. */
async function playQuizRound(page: Page, wrong: number[]) {
  const prompts = new Set<string>();
  for (let n = 1; n <= 5; n++) {
    await expect(page.getByTestId('quiz-progress')).toHaveText(`Pergunta ${n} de 5`);
    const prompt = (await page.getByTestId('quiz-prompt').textContent())!.trim();
    prompts.add(prompt);
    const q = QUIZ_QUESTIONS.find((x) => x.prompt === prompt)!;
    await page.getByTestId(`quiz-option-${wrong.includes(n) ? (q.answer + 1) % 4 : q.answer}`).click();
    await expect(page.getByText('Você ganhou um jogador!')).toHaveCount(0);
    await page.getByRole('button', { name: n < 5 ? 'Próxima ›' : 'Ver resultado ›' }).click();
  }
  expect(prompts.size).toBe(5);
}

test('quiz escolar: maioria de acertos dá um jogador, que entra no time e o deixa mais forte', async ({ page }) => {
  await onboarding(page);
  await page.goto('/quiz');
  for (const lvl of ['facil', 'medio', 'dificil', 'desafio']) await expect(page.getByTestId(`quiz-start-${lvl}`)).toBeEnabled();
  await page.getByTestId('quiz-start-desafio').click();
  await playQuizRound(page, [2, 4]);
  await expect(page.getByTestId('quiz-summary')).toContainText('Você acertou 3 de 5');
  await expect(page.getByText('Você ganhou um jogador!')).toHaveCount(1);
  await page.getByTestId('field-card').click();
  await expect(page.getByTestId('field-done')).toContainText(/Titular! Força do time: 6[789]/);
  await page.getByRole('button', { name: 'Nova rodada' }).click();
  await expect(page.getByTestId('quiz-progress')).toHaveText('Pergunta 1 de 5');
});

test('quiz escolar: sem a maioria não ganha jogador, e sair no meio não perde a rodada', async ({ page }) => {
  await onboarding(page);
  await page.goto('/quiz');
  await page.getByTestId('quiz-start-facil').click();
  await playQuizRound(page, [1, 3, 5]);
  await expect(page.getByTestId('quiz-summary')).toContainText('Faltou 1 acerto para ganhar o jogador');
  await expect(page.getByText('Você ganhou um jogador!')).toHaveCount(0);
  await page.getByRole('button', { name: 'Nova rodada' }).click();
  await page.getByTestId('quiz-option-0').click();
  await page.getByRole('button', { name: 'Próxima ›' }).click();
  await expect(page.getByTestId('quiz-progress')).toHaveText('Pergunta 2 de 5');
  const prompt = await page.getByTestId('quiz-prompt').textContent();
  await page.reload();
  await expect(page.getByTestId('quiz-start-facil')).toHaveText('Continuar');
  await page.getByTestId('quiz-start-facil').click();
  await expect(page.getByTestId('quiz-progress')).toHaveText('Pergunta 2 de 5');
  await expect(page.getByTestId('quiz-prompt')).toHaveText(prompt!);
});

test('loja de pacotes: compra com o saldo, confirma e abre', async ({ page }) => {
  await onboarding(page);
  await page.goto('/album?aba=pacotes');
  await expect(page.getByTestId('buy-pack-lendario')).toBeDisabled();
  await page.getByTestId('buy-pack-bronze').click();
  await page.getByRole('dialog', { name: 'Comprar pacote' }).getByRole('button', { name: 'Confirmar' }).click();
  await expect.poll(() => balance(page)).toBe(5000);
  await expect(page.getByText('Comprado com moedas')).toBeVisible();
  // sem saldo para outro
  await expect(page.getByTestId('buy-pack-bronze')).toBeDisabled();
  await page.reload();
  await page.getByRole('button', { name: 'Abrir', exact: true }).last().click();
  await expect(page.getByRole('dialog', { name: 'Abrindo pacote' })).toBeVisible();
});

test('tempo esgotado: bloqueia o jogo, mas o quiz continua liberado', async ({ page }) => {
  await onboarding(page);
  await page.evaluate(() => {
    const k = 'craques-fc:v1:guardian';
    const g = JSON.parse(localStorage.getItem(k)!);
    g.dailyLimitMinutes = 30;
    g.usage.seconds = 99_999;
    localStorage.setItem(k, JSON.stringify(g));
  });
  await page.goto('/mercado');
  const lock = page.getByRole('dialog', { name: 'Tempo de jogo esgotado' });
  await expect(lock).toBeVisible();
  await page.getByRole('button', { name: /Jogar o Quiz/ }).click();
  await expect(lock).toBeHidden();
  await page.getByTestId('quiz-start-desafio').click();
  await expect(page.getByTestId('quiz-prompt')).toBeVisible();
  // fora do quiz, o bloqueio volta
  await page.goto('/partidas');
  await expect(lock).toBeVisible();
  // o responsável pode desligar: aí o quiz também para
  await page.evaluate(() => {
    const k = 'craques-fc:v1:guardian';
    localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)!), quizAlwaysOpen: false }));
  });
  await page.goto('/quiz');
  await expect(lock).toBeVisible();
  await expect(page.getByRole('button', { name: /Jogar o Quiz/ })).toHaveCount(0);
});

test('partida automática: termina, mostra placar e paga o prêmio', async ({ page }) => {
  await onboarding(page);
  await page.goto('/partidas');
  await page.getByRole('button', { name: 'Jogar' }).first().click();
  await page.getByRole('button', { name: /Fim/ }).click({ force: true });
  await expect(page.getByRole('button', { name: 'Jogar de novo' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Início' }).click();
  expect(await balance(page)).toBeGreaterThan(20000);
  await page.goto('/historico');
  await expect(page.getByText(/Vitória|Empate|Derrota/).first()).toBeVisible();
});

test('subir de nível: a partida mostra a figurinha ganha e ela entra no elenco', async ({ page }) => {
  await onboarding(page);
  await expect(page.getByText(/Faltam 200 XP para ganhar uma figurinha/)).toBeVisible();
  await page.evaluate(() => {
    const k = 'craques-fc:v1:state';
    const g = JSON.parse(localStorage.getItem(k)!);
    g.club.xp = 199;
    localStorage.setItem(k, JSON.stringify(g));
  });
  await page.goto('/partidas');
  await page.getByRole('button', { name: 'Jogar' }).first().click();
  await page.getByRole('button', { name: /Fim/ }).click({ force: true });
  const prize = page.getByTestId('level-up');
  await expect(prize).toBeVisible({ timeout: 20_000 });
  await expect(prize).toContainText('Nível 2!');
  await expect(prize).toContainText('Raro');
  await page.goto('/historico');
  await expect(page.getByText(/O clube subiu para o nível 2 e ganhou/)).toBeVisible();
});

test('treinamento: escolhe jogador e atributo, treina e o jogador descansa', async ({ page }) => {
  await onboarding(page);
  await page.goto('/treinamento');
  await expect(page.getByTestId('training-left')).toHaveText('5 de 5 hoje');
  await page.getByRole('button', { name: 'Treinar', exact: true }).first().click();
  const option = page.getByRole('button', { name: /Finalização/ });
  const before = Number((await option.innerText()).match(/\d+$/)![0]);
  await option.click();
  await page.getByTestId('training-stop').click({ force: true });
  await expect(page.getByTestId('training-result')).toContainText(/Finalização \+[12]/i);
  const gain = Number((await page.getByTestId('training-result').innerText()).match(/\+([12])/)![1]);
  await expect(page.getByTestId('training-result')).toContainText(new RegExp(`FIN\\s*${before + gain}`));
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByTestId('training-left')).toHaveText('4 de 5 hoje');
  await expect(page.getByRole('button', { name: 'Descansa' })).toHaveCount(1);
});

test('estádio: melhora de nível com o saldo e troca o nome', async ({ page }) => {
  await onboarding(page);
  await page.goto('/estadio');
  await page.getByTestId('stadium-upgrade').click();
  await page.getByRole('dialog', { name: 'Melhorar estádio' }).getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Nível 2: Estádio pequeno')).toBeVisible();
  expect(await balance(page)).toBe(10000);
  await expect(page.getByTestId('stadium-upgrade')).toBeDisabled();
  await page.getByRole('button', { name: /Nome/ }).click();
  await page.getByRole('textbox', { name: 'Nome do estádio' }).fill('Arena do Gui');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('heading', { name: 'Arena do Gui' })).toBeVisible();
});

test('campeonatos: disputa a Liga Nacional inteira até a classificação final', async ({ page }) => {
  await onboarding(page);
  await page.goto('/campeonatos');
  await page.getByTestId('champ-liga').click();
  await page.getByTestId('champ-start').click();
  for (let round = 1; round <= 7; round++) {
    await expect(page.getByText(`${round}ª rodada ·`)).toBeVisible();
    await page.getByTestId('champ-play').click();
    await page.getByRole('button', { name: /Fim/ }).click({ force: true });
    await expect(page.getByTestId('champ-outcome')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Campeonato' }).click();
  }
  await expect(page.getByTestId('champ-final')).toBeVisible();
  await expect(page.getByTestId('league-table').getByRole('row')).toHaveCount(9);
  await expect(page.getByTestId('champ-start')).toHaveText('Jogar nova edição');
});

test('mata-mata: empate leva aos pênaltis e volta para o campeonato', async ({ page }) => {
  await onboarding(page);
  await page.goto('/campeonatos?c=bairro');
  await page.getByTestId('champ-start').click();
  await expect(page.getByTestId('champ-play')).toBeVisible();
  // nova edição até sair um empate (os jogos são sorteados)
  for (let i = 0; i < 40; i++) {
    await page.getByTestId('champ-play').click();
    await page.getByRole('button', { name: /Fim/ }).click({ force: true });
    await expect(page.getByTestId('champ-outcome')).toBeVisible({ timeout: 20_000 });
    if (await page.getByText('Vai para os pênaltis!').isVisible()) break;
    await page.getByRole('button', { name: 'Campeonato' }).click();
    const again = page.getByTestId('champ-start');
    await expect(again.or(page.getByTestId('champ-play'))).toBeVisible();
    if (await again.isVisible()) await again.click();
  }
  await page.getByRole('button', { name: /Pênaltis/ }).click();
  await expect(page.getByText(/Desempate · Copa do Bairro/)).toBeVisible();
  for (let i = 0; i < 40; i++) {
    const shoot = page.getByRole('button', { name: 'Chutar embaixo, à esquerda' });
    const dive = page.getByRole('button', { name: 'Pular para a esquerda' });
    const end = page.getByRole('link', { name: 'Voltar ao campeonato' });
    await expect(shoot.or(dive).or(end)).toBeVisible({ timeout: 10_000 });
    if (await end.isVisible()) break;
    await ((await shoot.isVisible()) ? shoot : dive).click();
    await page.waitForTimeout(1600);
  }
  await expect(page.getByTestId('champ-outcome')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao campeonato' }).click();
  await expect(page.getByText(/pên\. \d+-\d+/).first()).toBeVisible();
});

test('no celular: salva o progresso em arquivo e restaura em um aparelho novo e com PIN', async ({ page }) => {
  await onboarding(page);
  await page.goto('/celular');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('backup-save').click()]);
  expect(download.suggestedFilename()).toMatch(/^craques-fc-.*\.json$/);
  const path = (await download.path())!;
  // muda algo depois de salvar; restaurar volta ao ponto salvo, só com o PIN certo
  await page.goto('/estadio');
  await page.getByTestId('stadium-upgrade').click();
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.getByText('Nível 2: Estádio pequeno')).toBeVisible();
  await page.goto('/celular');
  await page.getByLabel('Arquivo de progresso').setInputFiles(path);
  await expect(page.getByTestId('backup-info')).toContainText('Gui');
  for (const d of '1111') await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.getByText('PIN incorreto.')).toBeVisible();
  for (const d of '2468') await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.getByText('Progresso restaurado!')).toBeVisible();
  expect(await balance(page)).toBe(20000);
  // aparelho novo: restaura já no cadastro
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.locator('input[type=password]').nth(0).fill('1357');
  await page.locator('input[type=password]').nth(1).fill('1357');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Já tenho um progresso salvo').click();
  await page.getByLabel('Arquivo de progresso').setInputFiles(path);
  await page.getByRole('button', { name: 'Continuar com este clube' }).click();
  await expect(page.getByText('Técnico Gui')).toBeVisible();
});

test('área do responsável: exige PIN e bloqueia PIN errado', async ({ page }) => {
  await onboarding(page);
  await page.goto('/responsavel');
  await expect(page.getByText('Área protegida', { exact: false })).toBeVisible();
  for (const d of '1111') await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.getByText('PIN incorreto.')).toBeVisible();
  for (const d of '2468') await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.getByText('Limite diário')).toBeVisible();
});

test('pênaltis: bate e defende até o fim da disputa, e retoma depois de recarregar', async ({ page }) => {
  await onboarding(page);
  await page.getByTestId('dashboard-penaltis').click();
  await page.getByRole('button', { name: 'Desafiar' }).first().click();
  await expect(page.getByText('Sua vez de bater!')).toBeVisible();
  await page.getByRole('button', { name: 'Chutar embaixo, à esquerda' }).click();
  await expect(page.getByText('Sua vez de defender!')).toBeVisible({ timeout: 5000 });
  // recarregar não perde nem muda a disputa
  await page.reload();
  await expect(page.getByText('Sua vez de defender!')).toBeVisible();
  for (let i = 0; i < 40; i++) {
    if (await page.getByTestId('penalty-result').isVisible()) break;
    const shoot = page.getByRole('button', { name: 'Chutar no alto, à direita' });
    if (await shoot.isVisible()) await shoot.click();
    else {
      const dive = page.getByRole('button', { name: 'Pular para a esquerda' });
      if (await dive.isVisible()) await dive.click();
    }
    await page.waitForTimeout(1700);
  }
  await expect(page.getByTestId('penalty-result')).toBeVisible();
  await page.getByRole('button', { name: 'Jogar de novo' }).click();
  await expect(page.getByRole('button', { name: 'Desafiar' }).first()).toBeVisible();
});

test('PWA: manifesto, ícones e service worker', async ({ page, request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.name).toContain('CRAQUES');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  await page.goto('/');
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  expect(sw).toBe(true);
});
