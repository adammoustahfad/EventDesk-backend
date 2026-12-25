import { CalendarCheck2, Loader2 } from 'lucide-react'
import { useLangue } from '../../hooks/useLangue'

/**
 * Écran de chargement plein écran affiché brièvement pendant la vérification
 * de la session JWT ou le chargement différé d'une page.
 */
function EcranChargement({ message }) {
  const { t } = useLangue()
  const texte = message || t('commun.chargement')

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-8 py-7 text-card-foreground shadow-sm">
        <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <CalendarCheck2 className="size-6" aria-hidden="true" />
        </span>
        <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
        <p className="m-0 text-sm font-medium text-muted-foreground">{texte}</p>
      </div>
    </div>
  )
}

export default EcranChargement
