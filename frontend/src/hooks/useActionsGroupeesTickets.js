import { useCallback, useMemo, useState } from 'react'
import { useLangue } from '@/hooks/useLangue'
import ticketService from '@/services/ticketService'
import { STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'
import { peutAffecterTicket } from '@/utils/permissions'
import { estTransitionAutorisee } from '@/utils/workflow'

/**
 * Hook dédié à la sélection multiple et aux actions groupées (Bulk actions) sur les tickets :
 * changement de statut validé par workflow.js et affectation de masse par l'Organisateur/Admin.
 */
export function useActionsGroupeesTickets({
  ticketsFiltres,
  ticketsPage,
  techniciens,
  utilisateur,
  onTicketsMisAJour,
  toast,
}) {
  const { langue, t } = useLangue()
  const [idsSelectionnes, setIdsSelectionnes] = useState([])
  const [actionEnAttente, setActionEnAttente] = useState(null)
  const [actionEnCours, setActionEnCours] = useState(false)

  const ticketsSelectionnes = useMemo(
    () => ticketsFiltres.filter((ticket) => idsSelectionnes.includes(ticket.id)),
    [ticketsFiltres, idsSelectionnes],
  )

  const basculerSelectionTicket = useCallback((idTicket) => {
    setIdsSelectionnes((actuels) =>
      actuels.includes(idTicket) ? actuels.filter((id) => id !== idTicket) : [...actuels, idTicket],
    )
  }, [])

  const basculerSelectionPage = useCallback(
    (toutCocher) => {
      const idsPage = ticketsPage.map((t) => t.id)
      setIdsSelectionnes((actuels) =>
        toutCocher
          ? Array.from(new Set([...actuels, ...idsPage]))
          : actuels.filter((id) => !idsPage.includes(id)),
      )
    },
    [ticketsPage],
  )

  const retirerDeLaSelection = useCallback((idTicket) => {
    setIdsSelectionnes((actuels) => actuels.filter((id) => id !== idTicket))
  }, [])

  const viderSelection = useCallback(() => {
    setIdsSelectionnes([])
  }, [])

  const libelleConfirmation = useMemo(() => {
    if (!actionEnAttente) return ''
    if (actionEnAttente.type === 'STATUT') {
      const libelle = obtenirLibelleStatut(actionEnAttente.valeur, langue)
      return t('tickets.confirmGroupeeStatutMsg', {
        count: ticketsSelectionnes.length,
        statut: libelle,
      })
    }
    const tech = techniciens.find((item) => item.id === actionEnAttente.valeur)
    return t('tickets.confirmGroupeeAffectationMsg', {
      count: ticketsSelectionnes.length,
      nom: tech?.nom ?? '',
    })
  }, [actionEnAttente, ticketsSelectionnes.length, techniciens, langue, t])

  async function executerActionGroupee() {
    if (!actionEnAttente) return
    setActionEnCours(true)

    try {
      const misAJourParId = new Map()
      let reussis = 0
      let ignores = 0

      if (actionEnAttente.type === 'STATUT') {
        const statutCible = actionEnAttente.valeur
        for (const ticket of ticketsSelectionnes) {
          if (!estTransitionAutorisee(ticket, statutCible, utilisateur)) {
            ignores += 1
            continue
          }
          const motif =
            statutCible === STATUTS_TICKET.OUVERT && ticket.statut === STATUTS_TICKET.CLOTURE
              ? 'Réouverture groupée par l’organisateur'
              : ''
          const resultat = await ticketService.changerStatutTicket(
            ticket.id,
            statutCible,
            utilisateur,
            motif,
            ticket.statut,
          )
          misAJourParId.set(resultat.id, resultat)
          reussis += 1
        }
      } else if (actionEnAttente.type === 'AFFECTATION' && peutAffecterTicket(utilisateur)) {
        const technicienId = actionEnAttente.valeur
        for (const ticket of ticketsSelectionnes) {
          if (ticket.archive || ticket.statut === STATUTS_TICKET.CLOTURE) {
            ignores += 1
            continue
          }
          const resultat = await ticketService.affecterTicket(ticket.id, technicienId, utilisateur)
          misAJourParId.set(resultat.id, resultat)
          reussis += 1
        }
      }

      if (misAJourParId.size > 0) {
        onTicketsMisAJour(misAJourParId)
      }

      setIdsSelectionnes([])
      setActionEnAttente(null)

      if (reussis > 0) {
        const detailIgnores = ignores > 0 ? t('tickets.toastMasseIgnores', { count: ignores }) : ''
        toast.succes(t('tickets.toastMasseSucces', { count: reussis, ignores: detailIgnores }))
      } else {
        toast.avertissement(t('tickets.toastMasseAucunEligible'))
      }
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurActionGroupee'))
    } finally {
      setActionEnCours(false)
    }
  }

  return {
    idsSelectionnes,
    ticketsSelectionnes,
    actionEnAttente,
    actionEnCours,
    libelleConfirmation,
    setActionEnAttente,
    basculerSelectionTicket,
    basculerSelectionPage,
    retirerDeLaSelection,
    viderSelection,
    executerActionGroupee,
  }
}
