import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation, extraireCollectionApi } from './apiHelpers'
import {
  creerNotificationSimuleeDemo,
  listerNotificationsDemo,
  marquerCommeLueDemo,
  marquerToutesLuesDemo,
} from './mock/notificationsDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'

/**
 * Service de gestion des notifications (e-mail + centre en direct via Mercure).
 *
 * ENDPOINTS SYMFONY ATTENDUS (à confirmer avec l'équipe backend) :
 * - GET   /notifications                  : liste des notifications de l'utilisateur connecté
 * - PATCH /notifications/{id}/lire        : marque une notification comme lue
 * - PATCH /notifications/tout-lire        : marque toutes les notifications comme lues
 */

/**
 * Normalise une notification reçue depuis l'API Symfony ou un événement SSE Mercure
 * (compatible snake_case et camelCase).
 */
export function normaliserNotification(brut) {
  if (!brut || typeof brut !== 'object') {
    return {
      id: Date.now(),
      type: 'STATUT_CHANGE',
      titre: 'Notification EventDesk',
      message: '',
      lue: false,
      dateEnvoi: new Date().toISOString(),
      lien: '/tickets',
    }
  }

  return {
    id: brut.id ?? Date.now(),
    type: brut.type ?? 'STATUT_CHANGE',
    titre: brut.titre ?? 'Notification EventDesk',
    message: brut.message ?? '',
    lue: Boolean(brut.lue),
    dateEnvoi: brut.dateEnvoi ?? brut.date_envoi ?? new Date().toISOString(),
    lien: brut.lien ?? (brut.ticket_id ? `/tickets/${brut.ticket_id}` : '/tickets'),
  }
}

async function recupererNotifications(utilisateur) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(200)
    return listerNotificationsDemo(utilisateur?.role)
  }

  try {
    const reponse = await api.get('/notifications')
    return extraireCollectionApi(reponse.data).map(normaliserNotification)
  } catch (erreur) {
    // Tant que le module Notification n'est pas exposé côté Symfony (404), on retourne une liste vide.
    if (erreur?.response?.status === 404) {
      return []
    }
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

async function marquerCommeLue(id) {
  if (MODE_DEMONSTRATION) {
    marquerCommeLueDemo(id)
    return
  }

  try {
    await api.patch(`/notifications/${id}/lire`)
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

async function marquerToutesCommeLues(utilisateur) {
  if (MODE_DEMONSTRATION) {
    marquerToutesLuesDemo(utilisateur?.role)
    return
  }

  try {
    await api.patch('/notifications/tout-lire')
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

function simulerNotificationTempsReel(utilisateur) {
  if (!MODE_DEMONSTRATION) return null
  return creerNotificationSimuleeDemo(utilisateur?.role)
}

const notificationService = {
  recupererNotifications,
  marquerCommeLue,
  marquerToutesCommeLues,
  simulerNotificationTempsReel,
}

export default notificationService
