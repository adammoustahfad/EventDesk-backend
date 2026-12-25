import { useCallback, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { PRIORITES, STATUTS_TICKET } from '@/utils/constantes'
import { lireParametresUrlActuels } from '@/utils/pagination'
import { evaluerEtatSla } from '@/utils/sla'
import { useDebounce } from './useDebounce'
import { usePaginationUrl } from './usePaginationUrl'

const PAR_PAGE_DEFAUT = 6

const POIDS_PRIORITE = {
  [PRIORITES.CRITIQUE]: 4,
  [PRIORITES.HAUTE]: 3,
  [PRIORITES.MOYENNE]: 2,
  [PRIORITES.BASSE]: 1,
}

const MODES_VUE_VALIDES = ['tableau', 'cartes', 'kanban']

/**
 * Hook métier encapsulant la recherche (debounced), les filtres rapides,
 * la persistance complète dans l'URL (filtres + page + parPage), le tri,
 * la pagination et les compteurs de PageTickets.
 */
export function useFiltresTickets(listeTickets, utilisateur, refConteneur = null) {
  const { pathname } = useLocation()
  const [parametresUrl, setParametresUrl] = useSearchParams()

  const rechercheUrl = parametresUrl.get('recherche') ?? ''
  const filtreStatut = parametresUrl.get('statut') ?? 'TOUS'
  const filtrePriorite = parametresUrl.get('priorite') ?? 'TOUTES'
  const filtreEvenement = parametresUrl.get('evenement') ?? 'TOUS'
  const uniquementEnRetard = parametresUrl.get('retard') === '1'
  const filtreRapide = parametresUrl.get('rapide') ?? ''
  const tri = parametresUrl.get('tri') ?? 'ECHEANCE_ASC'
  const vueUrl = parametresUrl.get('vue') ?? 'tableau'
  const modeAffichage = MODES_VUE_VALIDES.includes(vueUrl) ? vueUrl : 'tableau'
  const ouvrirCreationUrl = parametresUrl.get('creer') === '1'

  const [recherche, setRecherche] = useState(rechercheUrl)
  const rechercheDifferee = useDebounce(recherche, 200)
  const [derniereRechercheUrl, setDerniereRechercheUrl] = useState(rechercheUrl)

  if (rechercheUrl !== derniereRechercheUrl) {
    setDerniereRechercheUrl(rechercheUrl)
    setRecherche(rechercheUrl)
  }

  const mettreAJourParametreUrl = useCallback(
    (cle, valeur, valeurParDefaut = '', { reinitialiserPage = false } = {}) => {
      setParametresUrl(
        (actuels) => {
          const copie = lireParametresUrlActuels(actuels, pathname)
          if (!valeur || valeur === valeurParDefaut) {
            copie.delete(cle)
          } else {
            copie.set(cle, valeur)
          }
          if (reinitialiserPage) {
            copie.delete('page')
          }
          return copie
        },
        { replace: true },
      )
    },
    [pathname, setParametresUrl],
  )

  const ticketsActifs = useMemo(
    () => listeTickets.filter((ticket) => !ticket.archive),
    [listeTickets],
  )

  // Compteurs de synthèse en haut de page.
  const compteurs = useMemo(() => {
    let ouverts = 0
    let enCours = 0
    let enRetard = 0
    let resolus = 0

    ticketsActifs.forEach((ticket) => {
      if (
        ticket.statut === STATUTS_TICKET.NOUVEAU ||
        ticket.statut === STATUTS_TICKET.OUVERT ||
        ticket.statut === STATUTS_TICKET.AFFECTE
      ) {
        ouverts += 1
      } else if (ticket.statut === STATUTS_TICKET.EN_COURS) {
        enCours += 1
      } else if (
        ticket.statut === STATUTS_TICKET.RESOLU ||
        ticket.statut === STATUTS_TICKET.CLOTURE
      ) {
        resolus += 1
      }

      if (evaluerEtatSla(ticket).enRetard) {
        enRetard += 1
      }
    })

    return { total: ticketsActifs.length, ouverts, enCours, enRetard, resolus }
  }, [ticketsActifs])

  // Recherche intelligente, filtres rapides, filtres multiples et tri.
  const ticketsFiltres = useMemo(() => {
    const terme = rechercheDifferee.trim().toLowerCase()

    const resultat = ticketsActifs.filter((ticket) => {
      if (filtreStatut !== 'TOUS' && ticket.statut !== filtreStatut) return false
      if (filtrePriorite !== 'TOUTES' && ticket.priorite !== filtrePriorite) return false
      if (filtreEvenement !== 'TOUS' && String(ticket.evenementId) !== filtreEvenement) {
        return false
      }

      const etatSla = evaluerEtatSla(ticket)
      if (uniquementEnRetard && !etatSla.enRetard) return false

      if (filtreRapide === 'mes') {
        const estLieAUtilisateur =
          ticket.demandeurId === utilisateur?.id || ticket.technicienId === utilisateur?.id
        if (!estLieAUtilisateur) return false
      } else if (filtreRapide === 'sla') {
        if (!etatSla.enRetard && !etatSla.procheEcheance) return false
      } else if (filtreRapide === 'non_affectes') {
        const estTermine =
          ticket.statut === STATUTS_TICKET.RESOLU || ticket.statut === STATUTS_TICKET.CLOTURE
        if (ticket.technicienId || estTermine) return false
      }

      if (terme) {
        const contenu =
          `${ticket.reference} ${ticket.titre} ${ticket.description} ${ticket.evenementTitre} ${ticket.demandeurNom} ${ticket.technicienNom ?? ''}`.toLowerCase()
        if (!contenu.includes(terme)) return false
      }

      return true
    })

    resultat.sort((a, b) => {
      if (tri === 'PRIORITE_DESC') {
        return (POIDS_PRIORITE[b.priorite] ?? 0) - (POIDS_PRIORITE[a.priorite] ?? 0)
      }
      if (tri === 'CREATION_DESC') {
        return new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime()
      }
      const termineA =
        a.statut === STATUTS_TICKET.RESOLU || a.statut === STATUTS_TICKET.CLOTURE ? 1 : 0
      const termineB =
        b.statut === STATUTS_TICKET.RESOLU || b.statut === STATUTS_TICKET.CLOTURE ? 1 : 0
      if (termineA !== termineB) return termineA - termineB
      return new Date(a.echeance).getTime() - new Date(b.echeance).getTime()
    })

    return resultat
  }, [
    ticketsActifs,
    rechercheDifferee,
    filtreStatut,
    filtrePriorite,
    filtreEvenement,
    uniquementEnRetard,
    filtreRapide,
    tri,
    utilisateur?.id,
  ])

  const pagination = usePaginationUrl({
    totalElements: ticketsFiltres.length,
    parPageDefaut: PAR_PAGE_DEFAUT,
    refConteneur,
  })

  const ticketsPage = ticketsFiltres.slice(pagination.debutIndex, pagination.finIndex)

  const filtresActifs =
    recherche.trim() !== '' ||
    filtreStatut !== 'TOUS' ||
    filtrePriorite !== 'TOUTES' ||
    filtreEvenement !== 'TOUS' ||
    uniquementEnRetard ||
    filtreRapide !== ''

  const changerRecherche = useCallback(
    (valeur) => {
      setRecherche(valeur)
      setDerniereRechercheUrl(valeur)
      mettreAJourParametreUrl('recherche', valeur, '', { reinitialiserPage: true })
    },
    [mettreAJourParametreUrl],
  )

  const reinitialiserFiltres = useCallback(() => {
    setRecherche('')
    setDerniereRechercheUrl('')
    setParametresUrl(
      (actuels) => {
        const courants = lireParametresUrlActuels(actuels, pathname)
        const copie = new URLSearchParams()
        if (modeAffichage !== 'tableau') copie.set('vue', modeAffichage)
        const parPageActuel = courants.get('parPage')
        if (parPageActuel) copie.set('parPage', parPageActuel)
        return copie
      },
      { replace: true },
    )
  }, [modeAffichage, pathname, setParametresUrl])

  return {
    parPage: pagination.parPage,
    taillesDisponibles: pagination.taillesDisponibles,
    parametresUrl,
    ouvrirCreationUrl,
    recherche,
    filtreStatut,
    filtrePriorite,
    filtreEvenement,
    uniquementEnRetard,
    filtreRapide,
    tri,
    modeAffichage,
    pageValide: pagination.pageValide,
    directionPage: pagination.directionPage,
    compteurs,
    ticketsFiltres,
    ticketsPage,
    nombreTotalPages: pagination.nombreTotalPages,
    filtresActifs,
    reinitialiserPage: pagination.reinitialiserPage,
    mettreAJourParametreUrl,
    changerRecherche,
    changerPage: pagination.changerPage,
    changerParPage: pagination.changerParPage,
    reinitialiserFiltres,
  }
}
