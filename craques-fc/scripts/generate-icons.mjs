/**
 * Gera os ícones PNG do PWA a partir de public/favicon.svg usando o Chromium do Playwright.
 * Uso: npm run icons
 */
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const svg = readFileSync(path.join(root, 'public/favicon.svg'), 'utf8');
const out = path.join(root, 'public/icons');
mkdirSync(out, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192, pad: 0.06, bg: 'transparent' },
  { file: 'icon-512.png', size: 512, pad: 0.06, bg: 'transparent' },
  { file: 'icon-maskable-512.png', size: 512, pad: 0.2, bg: '#0a1530' },
  { file: 'apple-touch-icon.png', size: 180, pad: 0.12, bg: '#0a1530' },
];

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage();
for (const t of targets) {
  const inner = Math.round(t.size * (1 - t.pad * 2));
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<html><body style="margin:0;width:${t.size}px;height:${t.size}px;display:flex;align-items:center;justify-content:center;background:${t.bg}">` +
      svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `) +
      '</body></html>',
  );
  await page.screenshot({ path: path.join(out, t.file), omitBackground: t.bg === 'transparent' });
  console.log('✓', t.file);
}
await browser.close();
