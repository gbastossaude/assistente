import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

const preinstalled = '/opt/pw-browsers/chromium';
// Usa o Chromium pré-instalado do ambiente quando existir (ou PLAYWRIGHT_CHROMIUM_PATH).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH ?? (existsSync(preinstalled) ? preinstalled : undefined);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:4173',
    trace: 'off',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 180_000 },
});
