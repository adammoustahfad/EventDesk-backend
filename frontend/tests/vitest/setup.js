import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Nettoie automatiquement le DOM entre chaque test React.
afterEach(() => {
  cleanup()
})

// Polyfill ResizeObserver dans jsdom (utilisé par les composants Radix UI).
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// Fournit window.matchMedia dans jsdom (utilisé par CompteurAnime et les animations).
if (!window.matchMedia) {
  window.matchMedia = () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })
}
