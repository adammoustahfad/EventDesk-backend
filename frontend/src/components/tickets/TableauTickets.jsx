import { Archive, ExternalLink, Eye, MoreHorizontal, Pencil, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import TableauAnime from '@/components/common/TableauAnime'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { TableCell } from '@/components/ui/table'
import { useLangue } from '@/hooks/useLangue'
import { STATUTS_TICKET } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import BadgePriorite from './BadgePriorite'
import BadgeStatutTicket from './BadgeStatutTicket'
import IndicateurSla from './IndicateurSla'

/**
 * Tableau paginé des tickets avec sélection multiple (actions groupées selon le rôle),
 * aperçu rapide latéral et menu d'actions contextuelles.
 * Sur mobile (< 768 px), affiche une liste de cartes tactiles sans défilement horizontal.
 */
function TableauTickets({
  tickets = [],
  pageValide,
  directionPage,
  peutSelectionner = false,
  idsSelectionnes = [],
  onBasculerSelection,
  onBasculerToutPage,
  peutModifierTicket,
  peutAffecter = false,
  onApercu,
  onModifier,
  onAffecter,
  onArchiver,
}) {
  const { langue, t } = useLangue()
  const tousSelectionnesSurPage =
    tickets.length > 0 && tickets.every((ticket) => idsSelectionnes.includes(ticket.id))

  const colonnes = [
    ...(peutSelectionner
      ? [
          {
            cle: 'selection',
            className: 'w-10 no-print',
            libelle: (
              <Checkbox
                checked={tousSelectionnesSurPage}
                aria-label={t('tickets.toutSelectionnerPage')}
                onCheckedChange={(coche) => onBasculerToutPage(Boolean(coche))}
              />
            ),
          },
        ]
      : []),
    { cle: 'reference', libelle: t('tickets.colReference') },
    { cle: 'titre', libelle: t('tickets.colTicketContexte') },
    { cle: 'technicien', libelle: t('tickets.colTechnicien') },
    { cle: 'priorite', libelle: t('tickets.colPriorite') },
    { cle: 'statut', libelle: t('tickets.colStatut') },
    { cle: 'sla', libelle: t('tickets.colEcheanceSla') },
    { cle: 'actions', libelle: t('tickets.colActions'), className: 'text-end no-print' },
  ]

  return (
    <>
      {/* Vue mobile tactile (< md) évitant le défilement horizontal d'un tableau à 8 colonnes */}
      <div className="space-y-2.5 md:hidden">
        {tickets.map((ticket) => {
          const autoriseModification = peutModifierTicket(ticket)
          const estCloture = ticket.statut === STATUTS_TICKET.CLOTURE
          const estSelectionne = idsSelectionnes.includes(ticket.id)

          return (
            <div
              key={ticket.id}
              className="rounded-xl border border-border/80 bg-muted/20 p-3.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {peutSelectionner && (
                    <Checkbox
                      checked={estSelectionne}
                      aria-label={t('tickets.selectionnerTicket', { reference: ticket.reference })}
                      onCheckedChange={() => onBasculerSelection(ticket.id)}
                    />
                  )}
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="font-mono text-xs font-bold text-primary no-underline tabular-nums"
                  >
                    {ticket.reference}
                  </Link>
                </div>
                <div className="flex flex-wrap justify-end gap-1">
                  <BadgePriorite priorite={ticket.priorite} />
                  <BadgeStatutTicket statut={ticket.statut} />
                </div>
              </div>

              <Link
                to={`/tickets/${ticket.id}`}
                className="mt-2 block text-sm font-semibold leading-snug text-foreground no-underline"
              >
                {ticket.titre}
              </Link>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {ticket.evenementTitre} · {ticket.demandeurNom}
              </div>

              <div className="mt-3">
                <IndicateurSla ticket={ticket} compact />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                <span className="truncate text-xs text-muted-foreground">
                  {ticket.technicienNom || <span className="italic">{t('commun.nonAffecte')}</span>}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="size-8"
                    title={t('tickets.apercuRapide')}
                    aria-label={t('tickets.apercuRapideDe', { reference: ticket.reference })}
                    onClick={() => onApercu(ticket)}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                  </Button>
                  <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                    <Link to={`/tickets/${ticket.id}`} className="no-underline">
                      {t('commun.ouvrir')}
                    </Link>
                  </Button>
                  {(peutAffecter || autoriseModification) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="size-8"
                          aria-label={t('tickets.actionsPour', { reference: ticket.reference })}
                        >
                          <MoreHorizontal className="size-4" aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onSelect={() => onApercu(ticket)}>
                          <Eye aria-hidden="true" />
                          {t('tickets.apercuRapide')}
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="no-underline text-popover-foreground"
                          >
                            <ExternalLink aria-hidden="true" />
                            {t('commun.voirDetails')}
                          </Link>
                        </DropdownMenuItem>
                        {peutAffecter && !estCloture && (
                          <DropdownMenuItem onSelect={() => onAffecter(ticket)}>
                            <UserPlus aria-hidden="true" />
                            {t('tickets.affecterTechnicien')}
                          </DropdownMenuItem>
                        )}
                        {autoriseModification && (
                          <DropdownMenuItem onSelect={() => onModifier(ticket)}>
                            <Pencil aria-hidden="true" />
                            {t('tickets.modifierTicket')}
                          </DropdownMenuItem>
                        )}
                        {peutAffecter && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => onArchiver(ticket)}
                            >
                              <Archive aria-hidden="true" />
                              {t('tickets.archiverTicket')}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Tableau complet tablette et desktop (>= md) */}
      <div className="hidden md:block">
        <TableauAnime
          colonnes={colonnes}
          lignes={tickets}
          cleLigne={(ticket) => ticket.id}
          clePage={pageValide}
          direction={directionPage}
          rendreLigne={(ticket) => {
            const autoriseModification = peutModifierTicket(ticket)
            const estCloture = ticket.statut === STATUTS_TICKET.CLOTURE
            const estSelectionne = idsSelectionnes.includes(ticket.id)

            return (
              <>
                {peutSelectionner && (
                  <TableCell className="w-10 no-print">
                    <Checkbox
                      checked={estSelectionne}
                      aria-label={t('tickets.selectionnerTicket', { reference: ticket.reference })}
                      onCheckedChange={() => onBasculerSelection(ticket.id)}
                    />
                  </TableCell>
                )}
                <TableCell className="whitespace-nowrap">
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="font-mono text-xs font-semibold text-primary no-underline hover:underline"
                  >
                    {ticket.reference}
                  </Link>
                  <div className="text-[11px] text-muted-foreground">
                    {formaterDateHeure(ticket.dateCreation, langue)}
                  </div>
                </TableCell>
                <TableCell className="min-w-[180px] max-w-[235px]">
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="block truncate font-semibold text-foreground no-underline hover:text-primary hover:underline"
                  >
                    {ticket.titre}
                  </Link>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">
                    {ticket.evenementTitre} · {ticket.demandeurNom}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {ticket.technicienNom || (
                    <span className="italic text-muted-foreground">{t('commun.nonAffecte')}</span>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <BadgePriorite priorite={ticket.priorite} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <BadgeStatutTicket statut={ticket.statut} />
                </TableCell>
                <TableCell>
                  <IndicateurSla ticket={ticket} compact />
                </TableCell>
                <TableCell className="whitespace-nowrap text-end no-print">
                  <div className="inline-flex items-center gap-1">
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

                    <Button asChild variant="outline" size="sm" className="h-7.5 px-2.5 text-xs">
                      <Link to={`/tickets/${ticket.id}`} className="no-underline">
                        {t('commun.ouvrir')}
                      </Link>
                    </Button>

                    {(peutAffecter || autoriseModification) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t('tickets.actionsPour', { reference: ticket.reference })}
                          >
                            <MoreHorizontal className="size-4" aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onSelect={() => onApercu(ticket)}>
                            <Eye aria-hidden="true" />
                            {t('tickets.apercuRapide')}
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link
                              to={`/tickets/${ticket.id}`}
                              className="no-underline text-popover-foreground"
                            >
                              <ExternalLink aria-hidden="true" />
                              {t('commun.voirDetails')}
                            </Link>
                          </DropdownMenuItem>
                          {peutAffecter && !estCloture && (
                            <DropdownMenuItem onSelect={() => onAffecter(ticket)}>
                              <UserPlus aria-hidden="true" />
                              {t('tickets.affecterTechnicien')}
                            </DropdownMenuItem>
                          )}
                          {autoriseModification && (
                            <DropdownMenuItem onSelect={() => onModifier(ticket)}>
                              <Pencil aria-hidden="true" />
                              {t('tickets.modifierTicket')}
                            </DropdownMenuItem>
                          )}
                          {peutAffecter && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => onArchiver(ticket)}
                              >
                                <Archive aria-hidden="true" />
                                {t('tickets.archiverTicket')}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </TableCell>
              </>
            )
          }}
        />
      </div>
    </>
  )
}

export default TableauTickets
