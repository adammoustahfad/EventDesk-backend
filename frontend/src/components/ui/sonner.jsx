import { Toaster as SonnerToaster } from 'sonner'
import { useLangue } from '@/hooks/useLangue'
import { useTheme } from '@/hooks/useTheme'

/**
 * Conteneur de notifications toast propulsé par Sonner (standard shadcn/ui).
 * S'adapte automatiquement au thème clair/sombre et au sens d'écriture LTR/RTL d'EventDesk.
 */
export function Toaster(props) {
  const { theme } = useTheme()
  const { direction, estRtl } = useLangue()

  return (
    <SonnerToaster
      theme={theme === 'sombre' ? 'dark' : 'light'}
      dir={direction}
      position={estRtl ? 'bottom-left' : 'bottom-right'}
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'border border-border bg-card text-card-foreground shadow-lg rounded-lg font-sans text-sm',
          description: 'text-muted-foreground',
        },
      }}
      {...props}
    />
  )
}
