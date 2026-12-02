import { defineConfig, devices } from '@playwright/test';

// Os testes rodam contra o sistema JÁ NO AR (docker compose up -d --build + npm run seed).
// BASE_URL muda o endereço; o padrão é a aplicação local do docker-compose.yml.
export default defineConfig({
  testDir: './tests',
  // Os cenários criam doações no mesmo banco: em série, os prints ficam previsíveis.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  outputDir: './test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: '../docs/evidencias/playwright-report', open: 'never' }]
  ],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    screenshot: 'on',
    video: 'retain-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      // C1, C2, ERRO-01 e ERRO-02 pela interface, em tela de computador.
      name: 'desktop',
      testMatch: 'cenarios-integracao.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } }
    },
    {
      // Evidência parcial de H4/H8: o motorista no celular e o aviso sem conexão.
      name: 'celular',
      testMatch: 'celular.spec.ts',
      use: { ...devices['Pixel 7'] }
    }
  ]
});
