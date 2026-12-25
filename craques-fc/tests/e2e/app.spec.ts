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

test('quiz escolar: acerto dá um jogador e todos os níveis ficam abertos', async ({ page }) => {
  await onboarding(page);
  await page.goto('/quiz');
  for (const lvl of ['medio', 'dificil', 'desafio']) await expect(page.getByTestId(`quiz-start-${lvl}`)).toBeEnabled();
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('quiz-start-facil').click();
    const prompt = (await page.getByTestId('quiz-prompt').textContent())!.trim();
    const q = QUIZ_QUESTIONS.find((x) => x.prompt === prompt)!;
    await page.getByTestId(`quiz-option-${q.answer}`).click();
    await expect(page.getByText('Você ganhou um jogador!')).toBeVisible();
    await page.getByRole('button', { name: 'Escolher nível' }).click();
  }
  await expect(page.getByTestId('quiz-start-medio')).toBeEnabled();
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
