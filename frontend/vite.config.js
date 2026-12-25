import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Configuration Vite 8 (Rolldown) d'EventDesk :
 *  - React 19, Tailwind CSS v4 et alias "@/" pour les composants shadcn/ui.
 *  - Découpage fin du bundle (code-splitting) pour séparer les bibliothèques
 *    volumineuses (Recharts, Radix UI, React, icônes) en chunks cachables
 *    indépendamment et maintenir chaque chunk largement sous les 500 kB.
 */
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'recharts-vendor',
              test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal\.js-light|eventemitter3|recharts-scale|redux|@reduxjs)[\\/]/,
              priority: 30,
            },
            {
              name: 'radix-vendor',
              test: /node_modules[\\/](radix-ui|@radix-ui|@floating-ui|aria-hidden|react-remove-scroll)[\\/]/,
              priority: 25,
            },
            {
              name: 'ui-vendor',
              test: /node_modules[\\/](lucide-react|sonner|axios|clsx|tailwind-merge|class-variance-authority)[\\/]/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
})
