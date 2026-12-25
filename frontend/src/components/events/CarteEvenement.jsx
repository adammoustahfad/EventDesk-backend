import { memo } from 'react'
import { Archive, Clock, MapPin, Pencil, Ticket, UserCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { extraireVignetteDate, formaterPlageDates } from '@/utils/formatDate'
import BadgeStatutEvenement from './BadgeStatutEvenement'

/**
 * Carte SaaS surélevée présentant un événement dans la vue grille.
 */
function CarteEvenement({
  evenement,
  peutGerer = false,
  onModifier,
  onArchiver,
  delai = '0ms',
}) {
  const { langue, t } = useLangue()
  const vignette = extraireVignetteDate(evenement.dateDebut, langue)

  return (
    <article
      style={{ '--delai': delai }}
      className={cn(
        'group surface-carte-interactive anim-apparition flex h-full flex-col rounded-2xl border border-border/75 p-5 transition-all duration-200 hover:border-primary/50 hover:bg-primary/[0.04] dark:hover:bg-primary/[0.08] sm:p-6',
        evenement.archive && 'opacity-75',
      )}
    >
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-start gap-3.5">
          <div
            aria-hidden="true"
            className="flex w-13 shrink-0 flex-col items-center justify-center rounded-xl bg-primary/10 px-2 py-2 text-center ring-1 ring-inset ring-primary/20 transition-colors duration-200 group-hover:bg-primary/15 group-hover:ring-primary/35 dark:bg-indigo-500/15 dark:group-hover:bg-indigo-500/25"
          >
            <span className="text-lg font-extrabold leading-none text-primary dark:text-indigo-300 tabular-nums">
              {vignette.jour}
            </span>
            <span className="mt-1 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
              {vignette.mois}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <BadgeStatutEvenement evenement={evenement} />
              <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                <Ticket className="size-3.5" aria-hidden="true" />
                {evenement.nombreTickets} ticket{evenement.nombreTickets > 1 ? 's' : ''}
              </span>
            </div>
            <h2 className="m-0 text-[15px] font-bold leading-snug text-foreground">
              <Link
                to={`/evenements/${evenement.id}`}
                className="text-foreground no-underline transition-colors duration-200 group-hover:text-primary hover:text-primary"
              >
                {evenement.titre}
              </Link>
            </h2>
          </div>
        </div>

        <p className="m-0 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
          {evenement.description}
        </p>

        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="tabular-nums">
              {formaterPlageDates(evenement.dateDebut, evenement.dateFin, langue)}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span>{evenement.lieu}</span>
          </div>
          <div className="flex items-start gap-2">
            <UserCheck className="mt-0.5 size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span>{t('evenements.organisePar', { nom: evenement.organisateurNom })}</span>
          </div>
        </div>

        <div className="no-print mt-auto pt-2">
          <Separator className="mb-3.5" />
          <div className="flex items-center justify-between gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={`/evenements/${evenement.id}`} className="no-underline">
                {t('commun.voirDetails')}
              </Link>
            </Button>

            {peutGerer && !evenement.archive && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t('evenements.modifierEvenementTitre')}
                  aria-label={`${t('commun.modifier')} ${evenement.titre}`}
                  onClick={() => onModifier(evenement)}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t('evenements.archiverEvenementTitre')}
                  aria-label={`${t('commun.archiver')} ${evenement.titre}`}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => onArchiver(evenement)}
                >
                  <Archive className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export default memo(CarteEvenement)
