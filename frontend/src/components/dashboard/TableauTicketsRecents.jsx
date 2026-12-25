import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import Pagination from '@/components/common/Pagination'
import TableauAnime from '@/components/common/TableauAnime'
import BadgePriorite from '@/components/tickets/BadgePriorite'
import BadgeStatutTicket from '@/components/tickets/BadgeStatutTicket'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TableCell } from '@/components/ui/table'
import { useLangue } from '@/hooks/useLangue'

const ELEMENTS_PAR_PAGE = 5

/**
 * Tableau paginé des tickets prioritaires et récents sur le tableau de bord,
 * avec une vue cartes tactiles dédiée aux écrans mobiles (< 640 px).
 */
function TableauTicketsRecents({ tickets = [], titre }) {
  const { t } = useLangue()
  const [pageCourante, setPageCourante] = useState(1)
  const [direction, setDirection] = useState('suivant')

  const titreAffiche = titre || t('dashboard.recentsTitreDefaut')
  const colonnes = [
    { cle: 'reference', libelle: t('dashboard.colReference') },
    { cle: 'titre', libelle: t('dashboard.colIncidentEvenement') },
    { cle: 'priorite', libelle: t('dashboard.colPriorite') },
    { cle: 'statut', libelle: t('dashboard.colStatut') },
    { cle: 'technicien', libelle: t('dashboard.colTechnicien') },
    { cle: 'sla', libelle: t('dashboard.colSla') },
  ]

  const nombreTotalPages = Math.max(1, Math.ceil(tickets.length / ELEMENTS_PAR_PAGE))
  const pageValide = Math.min(pageCourante, nombreTotalPages)
  const debut = (pageValide - 1) * ELEMENTS_PAR_PAGE
  const ticketsPage = tickets.slice(debut, debut + ELEMENTS_PAR_PAGE)

  function changerPage(nouvellePage) {
    setDirection(nouvellePage < pageValide ? 'precedent' : 'suivant')
    setPageCourante(nouvellePage)
  }

  return (
    <Carte
      titre={titreAffiche}
      delai="240ms"
      actions={
        <Button asChild variant="outline" size="sm" className="no-print">
          <Link to="/tickets" className="no-underline">
            {t('dashboard.voirTousTickets')}
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      {tickets.length === 0 ? (
        <EtatVide
          icone={Ticket}
          titre={t('dashboard.recentsVideTitre')}
          message={t('dashboard.recentsVideMsg')}
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/tickets" className="no-underline">
                {t('dashboard.accederTickets')}
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* Liste cartes compactes sur mobile (< sm) masquée à l'impression au profit du tableau */}
          <div className="no-print space-y-2.5 sm:hidden">
            {ticketsPage.map((ticket) => (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="block rounded-xl border border-border/80 bg-muted/20 p-3.5 no-underline transition-colors active:bg-accent/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                    {ticket.reference}
                  </span>
                  <BadgeStatutTicket statut={ticket.statut} />
                </div>
                <div className="mt-1.5 text-sm font-semibold text-foreground leading-snug">
                  {ticket.titre}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">{ticket.evenement}</div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                  <BadgePriorite priorite={ticket.priorite} />
                  {ticket.enRetard ? (
                    <Badge variant="destructive" dot pulse className="tabular-nums">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      {ticket.slaLibelle}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {ticket.slaLibelle}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Tableau complet à partir de sm (>= 640 px) et toujours visible à l'impression */}
          <div className="hidden sm:block print:!block">
            <TableauAnime
              colonnes={colonnes}
              lignes={ticketsPage}
              cleLigne={(ticket) => ticket.id}
              clePage={pageValide}
              direction={direction}
              rendreLigne={(ticket) => (
                <>
                  <TableCell className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums">
                    <Link
                      to={`/tickets/${ticket.id}`}
                      className="text-primary no-underline hover:underline"
                    >
                      {ticket.reference}
                    </Link>
                  </TableCell>
                  <TableCell className="min-w-[230px]">
                    <Link
                      to={`/tickets/${ticket.id}`}
                      className="block font-semibold text-foreground no-underline transition-colors hover:text-primary hover:underline"
                    >
                      {ticket.titre}
                    </Link>
                    <div className="mt-0.5 text-xs text-muted-foreground">{ticket.evenement}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <BadgePriorite priorite={ticket.priorite} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <BadgeStatutTicket statut={ticket.statut} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs">
                    {ticket.technicien || (
                      <span className="italic text-muted-foreground">{t('commun.nonAffecte')}</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs tabular-nums">
                    {ticket.enRetard ? (
                      <Badge variant="destructive" dot pulse>
                        <AlertTriangle className="size-3" aria-hidden="true" />
                        {ticket.slaLibelle}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">{ticket.slaLibelle}</span>
                    )}
                  </TableCell>
                </>
              )}
            />
          </div>

          <Pagination
            pageCourante={pageValide}
            nombreTotalPages={nombreTotalPages}
            totalElements={tickets.length}
            parPage={ELEMENTS_PAR_PAGE}
            onChangerPage={changerPage}
          />
        </>
      )}
    </Carte>
  )
}

export default TableauTicketsRecents
