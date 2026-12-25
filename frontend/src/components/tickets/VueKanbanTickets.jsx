import { memo, useMemo } from 'react'
import { Eye, ExternalLink, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { ORDRE_WORKFLOW, obtenirLibelleStatut } from '@/utils/constantes'
import BadgePriorite from './BadgePriorite'
import BadgeStatutTicket from './BadgeStatutTicket'
import IndicateurSla from './IndicateurSla'

/**
 * Vue Kanban des tickets regroupés par statut du workflow officiel
 * (Nouveau → Ouvert → Affecté → En cours → Résolu → Clôturé).
 * Responsive avec défilement horizontal fluide sur écrans étroits.
 */
function VueKanbanTickets({ tickets = [], onApercu }) {
  const { langue, t } = useLangue()

  const colonnes = useMemo(() => {
    const groupes = Object.fromEntries(ORDRE_WORKFLOW.map((statut) => [statut, []]))
    tickets.forEach((ticket) => {
      if (groupes[ticket.statut]) {
        groupes[ticket.statut].push(ticket)
      }
    })
    return ORDRE_WORKFLOW.map((statut) => ({
      statut,
      elements: groupes[statut],
    }))
  }, [tickets])

  return (
    <div
      role="region"
      aria-label={t('tickets.kanbanRegionLabel')}
      className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:snap-none"
    >
      {colonnes.map((colonne) => (
        <section
          key={colonne.statut}
          aria-label={t('tickets.kanbanColonneLabel', {
            statut: obtenirLibelleStatut(colonne.statut, langue),
          })}
          className="flex w-[278px] shrink-0 snap-start flex-col rounded-2xl border border-border/80 bg-muted/30 p-3 sm:w-[285px]"
        >
          {/* En-tête de colonne avec badge statut et volume */}
          <header className="mb-3 flex items-center justify-between gap-2 px-1">
            <BadgeStatutTicket statut={colonne.statut} />
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-card px-1.5 text-[11px] font-bold text-muted-foreground tabular-nums ring-1 ring-border">
              {colonne.elements.length}
            </span>
          </header>

          {/* Liste des cartes de la colonne */}
          <div className="flex flex-1 flex-col gap-2.5">
            {colonne.elements.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border/80 px-3 py-8 text-center text-xs text-muted-foreground">
                {t('tickets.kanbanVide')}
              </div>
            ) : (
              colonne.elements.map((ticket) => (
                <article
                  key={ticket.id}
                  className={cn(
                    'surface-carte-interactive flex flex-col gap-2.5 rounded-xl p-3.5',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onApercu(ticket)}
                      className="border-0 bg-transparent p-0 font-mono text-[11px] font-bold text-primary hover:underline cursor-pointer tabular-nums"
                    >
                      {ticket.reference}
                    </button>
                    <BadgePriorite priorite={ticket.priorite} />
                  </div>

                  <button
                    type="button"
                    onClick={() => onApercu(ticket)}
                    className="line-clamp-2 border-0 bg-transparent p-0 text-start text-[13px] font-semibold leading-snug text-foreground transition-colors hover:text-primary cursor-pointer"
                  >
                    {ticket.titre}
                  </button>

                  <div className="space-y-1 text-[11px] text-muted-foreground">
                    <div className="truncate">{ticket.evenementTitre}</div>
                    <div className="flex items-center gap-1.5 truncate">
                      <Wrench className="size-3 shrink-0 text-primary/75" aria-hidden="true" />
                      <span className="truncate">
                        {ticket.technicienNom || <em className="italic">{t('commun.nonAffecte')}</em>}
                      </span>
                    </div>
                  </div>

                  <IndicateurSla ticket={ticket} compact />

                  <div className="flex items-center justify-between gap-1.5 border-t border-border/60 pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px]"
                      onClick={() => onApercu(ticket)}
                    >
                      <Eye className="size-3" aria-hidden="true" />
                      {t('tickets.apercu')}
                    </Button>
                    <Button asChild variant="outline" size="sm" className="h-7 px-2 text-[11px]">
                      <Link to={`/tickets/${ticket.id}`} className="no-underline">
                        {t('commun.ouvrir')}
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      ))}
    </div>
  )
}

export default memo(VueKanbanTickets)
