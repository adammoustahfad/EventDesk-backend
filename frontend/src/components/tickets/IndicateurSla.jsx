import { AlertTriangle, Timer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { DELAIS_SLA_EN_HEURES } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { evaluerEtatSla } from '@/utils/sla'

const COULEURS_BARRE = {
  danger: 'bg-rose-500',
  attention: 'bg-amber-500',
  succes: 'bg-emerald-500',
  neutre: 'bg-muted-foreground/45',
}

const VARIANTES_BADGE = {
  danger: 'destructive',
  attention: 'warning',
  succes: 'success',
  neutre: 'secondary',
}

/**
 * Indicateur SLA en tabular-nums (compact dans les tableaux/cartes, complet dans le panneau détail).
 */
function IndicateurSla({ ticket, compact = true }) {
  const { langue, t } = useLangue()
  const etat = evaluerEtatSla(ticket, 75, langue)
  const couleurBarre = COULEURS_BARRE[etat.variante] ?? COULEURS_BARRE.neutre

  if (compact) {
    return (
      <div className="min-w-[118px] tabular-nums">
        <div className="mb-1.5 flex items-center gap-1 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-1',
              etat.enRetard
                ? 'font-semibold text-rose-600 dark:text-rose-400'
                : etat.procheEcheance
                  ? 'font-semibold text-amber-600 dark:text-amber-400'
                  : 'text-muted-foreground',
            )}
          >
            {etat.enRetard && <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />}
            {etat.libelle}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            className={cn('h-full rounded-full transition-all duration-300', couleurBarre)}
            style={{ width: `${etat.pourcentage}%` }}
          />
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'rounded-xl p-4 ring-1 ring-inset transition-colors tabular-nums',
        etat.enRetard
          ? 'bg-rose-500/[0.06] ring-rose-500/25'
          : etat.procheEcheance
            ? 'bg-amber-500/[0.06] ring-amber-500/25'
            : 'bg-muted/35 ring-border/70',
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Timer className="size-4 text-primary" aria-hidden="true" />
          {t('sla.cible', { heures: DELAIS_SLA_EN_HEURES[ticket.priorite] ?? 24 })}
        </div>
        <Badge variant={VARIANTES_BADGE[etat.variante] ?? 'secondary'} dot pulse={etat.enRetard}>
          {etat.libelle}
        </Badge>
      </div>

      <div
        role="progressbar"
        aria-valuenow={etat.pourcentage}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mb-2.5 h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500', couleurBarre)}
          style={{ width: `${etat.pourcentage}%` }}
        />
      </div>

      <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{t('sla.echeance', { date: formaterDateHeure(ticket.echeance, langue) })}</span>
        <span className="font-semibold text-foreground/80">
          {t('sla.ecoule', { pourcent: etat.pourcentage })}
        </span>
      </div>
    </div>
  )
}

export default IndicateurSla
