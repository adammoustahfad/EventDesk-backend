import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation } from './apiHelpers'
import { genererDonneesDashboardDemo } from './mock/dashboardDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'

/**
 * Service dédié aux indicateurs et graphiques du tableau de bord.
 *
 * RÈGLE D'ARCHITECTURE :
 * - Mode démonstration (VITE_USE_MOCK_API=true) : retourne des données fictives
 *   cohérentes selon le rôle connecté, la période et l'événement filtré.
 * - Mode API (VITE_USE_MOCK_API=false) : appelle le backend Symfony.
 *   Les deux modes ne sont jamais mélangés silencieusement.
 *
 * ENDPOINT SYMFONY ATTENDU (contrat préservé + paramètre optionnel) :
 * - GET /dashboard?periode=7j|30j|90j[&evenementId={id}]
 *   Le backend identifie le rôle de l'utilisateur via son JWT et retourne
 *   uniquement les statistiques autorisées pour ce rôle.
 */

// Garantit la présence des champs optionnels (MTTR, periodePrecedente) même sur une réponse API partielle.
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

/**
 * Récupère les statistiques et séries de graphiques du tableau de bord.
 */
async function recupererStatistiques(role, periode = '30j', evenementId = null, langue) {
  const idEvenementFiltre =
    evenementId && evenementId !== 'TOUS' ? Number.parseInt(String(evenementId), 10) : null
  const evenementValide = Number.isFinite(idEvenementFiltre) ? idEvenementFiltre : null

  if (MODE_DEMONSTRATION) {
    // Délai court pour afficher la barre de progression et les squelettes de chargement.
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
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

const dashboardService = {
  recupererStatistiques,
}

export default dashboardService
