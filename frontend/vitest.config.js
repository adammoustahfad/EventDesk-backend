import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/**
 * Configuration Vitest pour les tests unitaires et composants React d'EventDesk.
 * Exécute exclusivement les fichiers situés dans `tests/vitest/`.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/vitest/**/*.test.{js,jsx}'],
    setupFiles: ['./tests/vitest/setup.js'],
    testTimeout: 15000,
    maxWorkers: 2,
    // Force le mode démonstration pour les tests unitaires, indépendamment de frontend/.env.
    env: {
      VITE_USE_MOCK_API: 'true',
    },
    restoreMocks: true,
    clearMocks: true,
  },
})
