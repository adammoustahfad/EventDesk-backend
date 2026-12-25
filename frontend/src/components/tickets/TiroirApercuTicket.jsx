import {
  Archive,
  CalendarDays,
  Clock,
  ExternalLink,
  Pencil,
  User,
  UserPlus,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useLangue } from '@/hooks/useLangue'
import { STATUTS_TICKET } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { peutConsulterEvenements, peutConsulterTicket } from '@/utils/permissions'
import BadgePriorite from './BadgePriorite'
import BadgeStatutTicket from './BadgeStatutTicket'
import IndicateurSla from './IndicateurSla'

/**
 * Tiroir latéral d'aperçu rapide d'un ticket (Sheet shadcn/ui).
 * Permet de consulter le résumé, le SLA et les actions clés depuis la liste ou le Kanban
 * sans quitter la page ni perdre les filtres ou la position de défilement.
 */
function TiroirApercuTicket({
  ticket,
  utilisateur,
  peutModifier = false,
  peutAffecter = false,
  onFermer,
  onModifier,
  onAffecter,
  onArchiver,
}) {
  const { langue, estRtl, t } = useLangue()
  // Défense en profondeur : un ticket non autorisé pour le rôle courant n'est jamais affiché.
  const ticketAutorise =
    ticket && (!utilisateur || peutConsulterTicket(utilisateur, ticket)) ? ticket : null
  const estCloture = ticketAutorise?.statut === STATUTS_TICKET.CLOTURE
  const peutOuvrirEvenement = peutConsulterEvenements(utilisateur)

  return (
    <Sheet open={Boolean(ticketAutorise)} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <SheetContent
        side={estRtl ? 'left' : 'right'}
        className="w-[94vw] max-w-md overflow-y-auto p-0 sm:w-full sm:max-w-lg"
      >
        {ticketAutorise && (
          <div className="flex min-h-full flex-col">
            <SheetHeader className="border-b border-border/80 bg-muted/25 px-5 py-4 pe-12 text-start">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-primary tabular-nums">
                  {ticket.reference}
                </span>
                <BadgePriorite priorite={ticket.priorite} />
                <BadgeStatutTicket statut={ticket.statut} />
              </div>
              <SheetTitle className="mt-1.5 text-base font-bold leading-snug">
                {ticket.titre}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {t('tickets.creeLe', { date: formaterDateHeure(ticket.dateCreation, langue) })} ·{' '}
                {ticket.evenementTitre}
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-5 p-5">
              {/* Suivi SLA détaillé */}
              <div className="rounded-xl border border-border/80 bg-card p-3.5">
                <IndicateurSla ticket={ticket} />
              </div>

              {/* Description complète */}
              <div className="space-y-1.5">
                <h3 className="m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {t('tickets.descriptionIncident')}
                </h3>
                <p className="m-0 whitespace-pre-line rounded-xl border border-border/70 bg-muted/20 p-3.5 text-sm leading-relaxed text-foreground/90">
                  {ticket.description}
                </p>
              </div>

              <Separator />

              {/* Métadonnées essentielles */}
              <dl className="m-0 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="size-3.5 text-primary/80" aria-hidden="true" />
                    {t('tickets.evenement')}
                  </dt>
                  <dd className="m-0 text-end font-medium text-foreground">
                    {peutOuvrirEvenement && ticket.evenementId ? (
                      <Link
                        to={`/evenements/${ticket.evenementId}`}
                        onClick={onFermer}
                        className="text-primary no-underline hover:underline"
                      >
                        {ticket.evenementTitre}
                      </Link>
                    ) : (
                      ticket.evenementTitre
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <User className="size-3.5 text-primary/80" aria-hidden="true" />
                    {t('tickets.demandeur')}
                  </dt>
                  <dd className="m-0 text-end font-medium text-foreground">
                    {ticket.demandeurNom}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Wrench className="size-3.5 text-primary/80" aria-hidden="true" />
                    {t('tickets.technicienAffecte')}
                  </dt>
                  <dd className="m-0 text-end font-medium text-foreground">
                    {ticket.technicienNom || (
                      <span className="italic text-muted-foreground">{t('commun.nonAffecte')}</span>
                    )}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5 text-primary/80" aria-hidden="true" />
                    {t('tickets.echeanceSla')}
                  </dt>
                  <dd className="m-0 text-end font-medium text-foreground tabular-nums">
                    {formaterDateHeure(ticket.echeance, langue)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Pied sticky avec actions autorisées selon le rôle */}
            <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 bg-card/95 p-4 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-1.5">
                {peutAffecter && !estCloture && !ticket.archive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onFermer()
                      onAffecter(ticket)
                    }}
                  >
                    <UserPlus className="size-3.5" aria-hidden="true" />
                    {t('tickets.affecter')}
                  </Button>
                )}

                {peutModifier && !estCloture && !ticket.archive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onFermer()
                      onModifier(ticket)
                    }}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    {t('commun.modifier')}
                  </Button>
                )}

                {peutAffecter && !ticket.archive && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      onFermer()
                      onArchiver(ticket)
                    }}
                  >
                    <Archive className="size-3.5" aria-hidden="true" />
                    {t('commun.archiver')}
                  </Button>
                )}
              </div>

              <Button asChild size="sm" className="w-full sm:w-auto">
                <Link to={`/tickets/${ticket.id}`} className="no-underline">
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {t('tickets.ouvrirFicheComplete')}
                </Link>
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

export default TiroirApercuTicket
