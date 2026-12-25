import { memo } from 'react'
import { CalendarDays, Clock, Eye, Pencil, User, UserPlus, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { STATUTS_TICKET } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import BadgePriorite from './BadgePriorite'
import BadgeStatutTicket from './BadgeStatutTicket'
import IndicateurSla from './IndicateurSla'

/**
 * Carte SaaS surélevée présentant un ticket dans la vue grille.
 */
function TicketCard({
  ticket,
  peutModifier = false,
  peutAffecter = false,
  onApercu,
  onModifier,
  onAffecter,
  delai = '0ms',
}) {
  const { langue, t } = useLangue()
  const estCloture = ticket.statut === STATUTS_TICKET.CLOTURE

  return (
    <article
      style={{ '--delai': delai }}
      className={cn(
        'surface-carte-interactive anim-apparition flex h-full flex-col rounded-2xl p-5 sm:p-6',
      )}
    >
      <div className="flex flex-1 flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={`/tickets/${ticket.id}`}
            className="font-mono text-xs font-bold text-primary no-underline hover:underline tabular-nums"
          >
            {ticket.reference}
          </Link>
          <div className="flex flex-wrap gap-1.5">
            <BadgePriorite priorite={ticket.priorite} />
            <BadgeStatutTicket statut={ticket.statut} />
          </div>
        </div>

        <div>
          <h2 className="m-0 mb-1.5 text-[15px] font-bold leading-snug text-foreground">
            <Link
              to={`/tickets/${ticket.id}`}
              className="text-foreground no-underline transition-colors hover:text-primary"
            >
              {ticket.titre}
            </Link>
          </h2>
          <p className="m-0 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
            {ticket.description}
          </p>
        </div>

        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="truncate">{ticket.evenementTitre}</span>
          </div>
          <div className="flex items-center gap-2">
            <User className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="truncate">
              {t('tickets.demandeurPrefixe', { nom: ticket.demandeurNom })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Wrench className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="truncate">
              {t('tickets.technicienPrefixe')}{' '}
              {ticket.technicienNom || (
                <em className="text-muted-foreground">{t('commun.nonAffecte')}</em>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
            <span className="tabular-nums">
              {t('tickets.creeLe', { date: formaterDateHeure(ticket.dateCreation, langue) })}
            </span>
          </div>
        </div>

        <IndicateurSla ticket={ticket} compact />

        <div className="mt-auto pt-2">
          <Separator className="mb-3.5" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Button asChild variant="outline" size="sm">
                <Link to={`/tickets/${ticket.id}`} className="no-underline">
                  {t('tickets.ouvrirTicket')}
                </Link>
              </Button>
              {onApercu && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t('tickets.apercuRapide')}
                  aria-label={t('tickets.apercuRapideDe', { reference: ticket.reference })}
                  onClick={() => onApercu(ticket)}
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>

            <div className="flex items-center gap-1">
              {peutAffecter && !estCloture && !ticket.archive && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t('tickets.affecterTechnicien')}
                  aria-label={`${t('tickets.affecter')} ${ticket.reference}`}
                  onClick={() => onAffecter(ticket)}
                >
                  <UserPlus className="size-3.5" aria-hidden="true" />
                </Button>
              )}
              {peutModifier && !estCloture && !ticket.archive && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t('tickets.modifierTicket')}
                  aria-label={`${t('commun.modifier')} ${ticket.reference}`}
                  onClick={() => onModifier(ticket)}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export default memo(TicketCard)
