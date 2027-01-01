import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation } from './apiHelpers'
import eventService from './eventService'
import { genererDonneesDashboardDemo } from './mock/dashboardDemo'
import ticketService from './ticketService'
import userService from './userService'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { ORDRE_WORKFLOW, PRIORITES, ROLES, STATUTS_TICKET } from '../utils/constantes'
import { evaluerEtatSla } from '../utils/sla'

/**
 * Service dédié aux indicateurs et graphiques du tableau de bord.
 *
 * RÈGLE D'ARCHITECTURE :
 * - Mode démonstration (VITE_USE_MOCK_API=true) : retourne des données fictives
 *   cohérentes selon le rôle connecté, la période et l'événement filtré.
 * - Mode API (VITE_USE_MOCK_API=false) : appelle GET /dashboard ; si l'endpoint
 *   analytique n'est pas encore exposé côté Symfony (404), agrège en direct les
 *   vraies données issues de GET /tickets (+ /events et /users selon le rôle).
 */

function normaliserReponseDashboard(brut, periode, evenementId) {
  return {
    ...brut,
    periode: brut?.periode ?? periode,
    evenementId: brut?.evenementId ?? evenementId ?? null,
    indicateurs: {
      totalTickets: 0,
      nouveaux: 0,
      ouverts: 0,
      affectes: 0,
      enCours: 0,
      resolus: 0,
      clotures: 0,
      enRetard: 0,
      tauxRespectSla: 0,
      mttrMinutes: null,
      evenementsActifs: 0,
      utilisateursActifs: 0,
      ...(brut?.indicateurs ?? {}),
    },
    periodePrecedente: brut?.periodePrecedente ?? null,
    parStatut: brut?.parStatut ?? {},
    parPriorite: Array.isArray(brut?.parPriorite) ? brut.parPriorite : [],
    evolution: Array.isArray(brut?.evolution) ? brut.evolution : [],
    slaParPriorite: Array.isArray(brut?.slaParPriorite) ? brut.slaParPriorite : [],
    chargeTechniciens: Array.isArray(brut?.chargeTechniciens) ? brut.chargeTechniciens : [],
    ticketsRecents: Array.isArray(brut?.ticketsRecents) ? brut.ticketsRecents : [],
  }
}

// Agrège des statistiques réelles à partir des collections REST /tickets, /events et /users
// lorsque GET /api/dashboard n'est pas encore implémenté côté Symfony.
async function agregerStatistiquesDepuisCollections(role, periode, evenementValide, langue) {
  const peutLireEvenements = role !== ROLES.TECHNICIEN
  const estAdmin = role === ROLES.ADMINISTRATEUR

  const [ticketsBruts, evenements, utilisateurs] = await Promise.all([
    ticketService.recupererTickets(null),
    peutLireEvenements ? eventService.recupererEvenements().catch(() => []) : Promise.resolve([]),
    estAdmin ? userService.recupererUtilisateurs().catch(() => []) : Promise.resolve([]),
  ])

  const titresEvenements = new Map(evenements.map((e) => [Number(e.id), e.titre]))
  const nomsUtilisateurs = new Map(utilisateurs.map((u) => [Number(u.id), u.nom]))

  const jours = periode === '7j' ? 7 : periode === '90j' ? 90 : 30
  const seuilDate = Date.now() - jours * 24 * 3600 * 1000

  const ticketsFiltres = ticketsBruts.filter((ticket) => {
    if (ticket.archive) return false
    if (evenementValide !== null && Number(ticket.evenementId) !== Number(evenementValide)) {
      return false
    }
    const ts = new Date(ticket.dateCreation).getTime()
    return Number.isNaN(ts) || ts >= seuilDate
  })

  const parStatut = Object.fromEntries(ORDRE_WORKFLOW.map((s) => [s, 0]))
  const parPrioriteCompte = Object.fromEntries(Object.values(PRIORITES).map((p) => [p, 0]))
  const slaCompteur = Object.fromEntries(
    Object.values(PRIORITES).map((p) => [p, { total: 0, horsDelai: 0 }]),
  )
  const chargeMap = new Map()
  let enRetard = 0
  let totalMttrMinutes = 0
  let nbResolusAvecDate = 0

  ticketsFiltres.forEach((ticket) => {
    if (parStatut[ticket.statut] !== undefined) parStatut[ticket.statut] += 1
    if (parPrioriteCompte[ticket.priorite] !== undefined) parPrioriteCompte[ticket.priorite] += 1

    const etatSla = evaluerEtatSla(ticket, 75, langue)
    if (etatSla.enRetard) enRetard += 1

    if (slaCompteur[ticket.priorite]) {
      slaCompteur[ticket.priorite].total += 1
      if (etatSla.enRetard) slaCompteur[ticket.priorite].horsDelai += 1
    }

    if (ticket.dateResolution && ticket.dateCreation) {
      const dureeMin =
        (new Date(ticket.dateResolution).getTime() - new Date(ticket.dateCreation).getTime()) /
        60000
      if (Number.isFinite(dureeMin) && dureeMin >= 0) {
        totalMttrMinutes += dureeMin
        nbResolusAvecDate += 1
      }
    }

    if (ticket.technicienId) {
      const nomTech =
        nomsUtilisateurs.get(Number(ticket.technicienId)) ??
        ticket.technicienNom ??
        `Technicien #${ticket.technicienId}`
      const entree = chargeMap.get(nomTech) ?? { nom: nomTech, affectes: 0, enCours: 0, enRetard: 0 }
      if (ticket.statut === STATUTS_TICKET.AFFECTE) entree.affectes += 1
      if (ticket.statut === STATUTS_TICKET.EN_COURS) entree.enCours += 1
      if (etatSla.enRetard) entree.enRetard += 1
      chargeMap.set(nomTech, entree)
    }
  })

  const totalTickets = ticketsFiltres.length
  const tauxRespectSla =
    totalTickets > 0 ? Math.round(((totalTickets - enRetard) / totalTickets) * 100) : 100
  const mttrMinutes = nbResolusAvecDate > 0 ? Math.round(totalMttrMinutes / nbResolusAvecDate) : null

  const ticketsRecents = [...ticketsFiltres]
    .sort((a, b) => new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime())
    .slice(0, 10)
    .map((ticket) => {
      const etatSla = evaluerEtatSla(ticket, 75, langue)
      return {
        id: ticket.id,
        reference: ticket.reference,
        titre: ticket.titre,
        evenementId: ticket.evenementId,
        evenement: titresEvenements.get(Number(ticket.evenementId)) ?? ticket.evenementTitre,
        priorite: ticket.priorite,
        statut: ticket.statut,
        technicien:
          (ticket.technicienId ? nomsUtilisateurs.get(Number(ticket.technicienId)) : null) ??
          ticket.technicienNom,
        demandeur:
          (ticket.demandeurId ? nomsUtilisateurs.get(Number(ticket.demandeurId)) : null) ??
          ticket.demandeurNom,
        slaLibelle: etatSla.libelle,
        enRetard: etatSla.enRetard,
      }
    })

  return normaliserReponseDashboard(
    {
      periode,
      evenementId: evenementValide,
      indicateurs: {
        totalTickets,
        nouveaux: parStatut[STATUTS_TICKET.NOUVEAU],
        ouverts: parStatut[STATUTS_TICKET.OUVERT],
        affectes: parStatut[STATUTS_TICKET.AFFECTE],
        enCours: parStatut[STATUTS_TICKET.EN_COURS],
        resolus: parStatut[STATUTS_TICKET.RESOLU],
        clotures: parStatut[STATUTS_TICKET.CLOTURE],
        enRetard,
        tauxRespectSla,
        mttrMinutes,
        evenementsActifs: evenements.filter((e) => !e.archive).length,
        utilisateursActifs: utilisateurs.filter((u) => u.actif).length,
      },
      parStatut,
      parPriorite: Object.values(PRIORITES).map((priorite) => ({
        priorite,
        total: parPrioriteCompte[priorite],
      })),
      evolution:
        totalTickets > 0
          ? [
              {
                libelle: periode,
                crees: totalTickets,
                resolus: parStatut[STATUTS_TICKET.RESOLU] + parStatut[STATUTS_TICKET.CLOTURE],
              },
            ]
          : [],
      slaParPriorite: Object.values(PRIORITES).map((priorite) => {
        const stats = slaCompteur[priorite]
        const respectes =
          stats.total > 0 ? Math.round(((stats.total - stats.horsDelai) / stats.total) * 100) : 100
        return { priorite, respectes, horsDelai: 100 - respectes }
      }),
      chargeTechniciens: Array.from(chargeMap.values()),
      ticketsRecents,
    },
    periode,
    evenementValide,
  )
}

/**
 * Récupère les statistiques et séries de graphiques du tableau de bord.
 */
async function recupererStatistiques(role, periode = '30j', evenementId = null, langue) {
  const idEvenementFiltre =
    evenementId && evenementId !== 'TOUS' ? Number.parseInt(String(evenementId), 10) : null
  const evenementValide = Number.isFinite(idEvenementFiltre) ? idEvenementFiltre : null

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(300)
    return genererDonneesDashboardDemo(role, periode, evenementValide, langue)
  }

  try {
    const params = { periode }
    if (evenementValide !== null) {
      params.evenementId = evenementValide
    }
    const reponse = await api.get('/dashboard', { params })
    return normaliserReponseDashboard(reponse.data, periode, evenementValide)
  } catch (erreur) {
    // Si GET /api/dashboard n'est pas encore exposé côté Symfony (404), on calcule les
    // statistiques en direct à partir des vraies collections REST MySQL.
    if (erreur?.response?.status === 404) {
      return agregerStatistiquesDepuisCollections(role, periode, evenementValide, langue)
    }
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

const dashboardService = {
  recupererStatistiques,
}

export default dashboardService
