import { defineConfig, devices } from '@playwright/test'

/**
 * Configuration Playwright pour la suite de tests E2E d'EventDesk.
 *
 * - Utilise le navigateur Google Chrome installé localement (`channel: 'chrome'`)
 *   afin d'éviter un téléchargement supplémentaire de binaires.
 * - Réutilise automatiquement le serveur Vite actif sur http://localhost:5173
 *   ou le démarre si nécessaire.
 */
const urlCible = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173'
const utiliseServeurExterne = Boolean(process.env.PLAYWRIGHT_BASE_URL)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: urlCible,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'fr-FR',
  },
  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: utiliseServeurExterne
    ? undefined
    : {
        command: 'npm run dev -- --port 5173 --strictPort',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
        timeout: 30_000,
      },
})
