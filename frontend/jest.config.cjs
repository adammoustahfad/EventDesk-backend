/**
 * Configuration Jest pour les tests unitaires, services et composants React d'EventDesk.
 * Exécute exclusivement les fichiers situés dans `tests/jest/` afin de coexister
 * proprement avec Vitest (`tests/vitest/`) et Playwright (`e2e/`).
 */
module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/tests/jest/**/*.test.{js,jsx}'],
  setupFilesAfterEnv: ['<rootDir>/tests/jest/setup.cjs'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': '<rootDir>/tests/jest/styleMock.cjs',
  },
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-react', { runtime: 'automatic' }],
        ],
      },
    ],
  },
  clearMocks: true,
  restoreMocks: true,
}
