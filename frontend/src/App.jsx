import { Direction } from 'radix-ui'
import { BrowserRouter } from 'react-router-dom'
import BarreProgression from '@/components/common/BarreProgression'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useLangue } from '@/hooks/useLangue'
import AuthProvider from './contexts/AuthProvider'
import ChargementProvider from './contexts/ChargementProvider'
import LangueProvider from './contexts/LangueProvider'
import NotificationProvider from './contexts/NotificationProvider'
import ThemeProvider from './contexts/ThemeProvider'
import ToastProvider from './contexts/ToastProvider'
import AppRoutes from './routes/AppRoutes'

// Synchronise la direction (ltr / rtl) avec tous les composants Radix UI (Select, Dialog, Sheet, Tabs, Tooltip...).
function FournisseurDirectionRadix({ children }) {
  const { direction } = useLangue()
  return <Direction.DirectionProvider dir={direction}>{children}</Direction.DirectionProvider>
}

/**
 * Composant racine : met en place les contextes globaux (langue FR/EN/AR, direction Radix RTL,
 * thème, progression de chargement, toasts Sonner, infobulles Radix, authentification,
 * notifications temps réel) et le routeur, puis délègue la navigation à AppRoutes.
 */
function App() {
  return (
    <LangueProvider>
      <FournisseurDirectionRadix>
        <ThemeProvider>
          {/* Isole la barre de progression haute afin que ses ticks (160 ms) ne re-rendent jamais le routeur. */}
          <ChargementProvider>
            <BarreProgression />
          </ChargementProvider>
          <TooltipProvider delayDuration={200}>
            <ToastProvider>
              <AuthProvider>
                <NotificationProvider>
                  <BrowserRouter>
                    <AppRoutes />
                  </BrowserRouter>
                </NotificationProvider>
              </AuthProvider>
            </ToastProvider>
          </TooltipProvider>
        </ThemeProvider>
      </FournisseurDirectionRadix>
    </LangueProvider>
  )
}

export default App
