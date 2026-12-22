import { defineConfig } from '@playwright/test'
import { RAIZ } from './e2e/apoio/versoes'

/** Os mesmos testes no motor do Safari e no Chrome, no tamanho do iPhone 13. O aparelho é montado em e2e/apoio/aparelho.ts. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  globalSetup: './e2e/apoio/versoes.ts',
  outputDir: `${RAIZ}/resultados`,
  fullyParallel: true,
  workers: process.env.CI ? 4 : 5,
  forbidOnly: !!process.env.CI,
  // O WebKit de teste pode cair sozinho; o relatório marca o teste que só passou na segunda vez.
  retries: process.env.CI ? 1 : 0,
  timeout: 180_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  projects: [
    { name: 'safari', use: { browserName: 'webkit' } },
    { name: 'chrome', use: { browserName: 'chromium' } },
  ],
})
