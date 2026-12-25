import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation, extraireCollectionApi } from './apiHelpers'
import {
  archiverEvenementDemo,
  creerEvenementDemo,
  listerEvenementsDemo,
  modifierEvenementDemo,
  trouverEvenementDemo,
} from './mock/evenementsDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { ROLES } from '../utils/constantes'
import {
  creerErreurAccesRefuse,
  peutConsulterEvenement,
  peutConsulterEvenements,
  peutGererEvenements,
} from '../utils/permissions'

/**
 * Service de gestion des événements.
 *
 * RÈGLE D'ARCHITECTURE :
 * - Mode démonstration (VITE_USE_MOCK_API=true) : manipule des données fictives en mémoire.
 * - Mode API (VITE_USE_MOCK_API=false) : communique avec Symfony / API Platform.
 *   Les deux modes ne sont jamais mélangés silencieusement.
 *
 * RÈGLE MÉTIER EVENTDESK :
 * - Aucune suppression physique (DELETE) : les événements sont archivés afin de
 *   préserver l'historique complet des tickets et interventions associées.
 * - Le Technicien n'a aucun accès au module Événements.
 * - Le Client consulte uniquement les événements actifs en lecture seule.
 * - Seuls l'Organisateur et l'Administrateur peuvent créer, modifier ou archiver.
 *
 * ENDPOINTS SYMFONY ATTENDUS (à confirmer avec l'équipe backend) :
 * - GET   /evenements              : liste des événements (hors ROLE_TECHNICIEN)
 * - GET   /evenements/{id}         : détail d'un événement (hors ROLE_TECHNICIEN)
 * - POST  /evenements              : création d'un événement (Organisateur / Admin)
 * - PATCH /evenements/{id}         : modification d'un événement (Organisateur / Admin)
 * - PATCH /evenements/{id}/archiver : archivage d'un événement (pas de DELETE)
 */

// Normalise un événement retourné par Symfony (snake_case ou camelCase) pour le frontend.
function normaliserEvenement(brut) {
  return {
    id: brut.id,
    titre: brut.titre ?? '',
    description: brut.description ?? '',
    dateDebut: brut.dateDebut ?? brut.date_debut ?? '',
    dateFin: brut.dateFin ?? brut.date_fin ?? '',
    lieu: brut.lieu ?? '',
    organisateurId: brut.organisateurId ?? brut.organisateur_id ?? brut.organisateur?.id ?? null,
    organisateurNom: brut.organisateurNom ?? brut.organisateur?.nom ?? 'Organisateur',
    archive: Boolean(brut.archive ?? brut.is_archived),
    nombreTickets: brut.nombreTickets ?? brut.tickets?.length ?? 0,
    ticketsOuverts: brut.ticketsOuverts ?? 0,
    ticketsAssocies: brut.ticketsAssocies ?? brut.tickets ?? [],
  }
}

function construireErreurApi(erreur) {
  const message = erreur.messageUtilisateur || extraireMessageErreurApi(erreur)
  if (erreur?.response?.status === 403) {
    return creerErreurAccesRefuse(message)
  }
  return new Error(message)
}

async function recupererEvenements(utilisateur = null) {
  if (utilisateur && !peutConsulterEvenements(utilisateur)) {
    throw creerErreurAccesRefuse("Votre rôle ne permet pas d'accéder aux événements.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(260)
    const evenements = listerEvenementsDemo()
    if (utilisateur?.role === ROLES.CLIENT) {
      return evenements.filter((evt) => !evt.archive)
    }
    return evenements
  }

  try {
    const reponse = await api.get('/evenements')
    const evenements = extraireCollectionApi(reponse.data).map(normaliserEvenement)
    if (utilisateur?.role === ROLES.CLIENT) {
      return evenements.filter((evt) => !evt.archive)
    }
    return evenements
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function recupererEvenementParId(id, utilisateur = null) {
  if (utilisateur && !peutConsulterEvenements(utilisateur)) {
    throw creerErreurAccesRefuse("Votre rôle ne permet pas d'accéder aux événements.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(220)
    const evenement = trouverEvenementDemo(id)
    if (!evenement) {
      throw new Error('Cet événement est introuvable.')
    }
    if (utilisateur && !peutConsulterEvenement(utilisateur, evenement)) {
      throw creerErreurAccesRefuse("Cet événement archivé n'est pas accessible pour votre rôle.")
    }
    return evenement
  }

  try {
    const reponse = await api.get(`/evenements/${id}`)
    const evenement = normaliserEvenement(reponse.data)
    if (utilisateur && !peutConsulterEvenement(utilisateur, evenement)) {
      throw creerErreurAccesRefuse("Cet événement archivé n'est pas accessible pour votre rôle.")
    }
    return evenement
  } catch (erreur) {
    if (erreur?.accesRefuse) throw erreur
    throw construireErreurApi(erreur)
  }
}

async function creerEvenement(donnees, utilisateur) {
  if (utilisateur && !peutGererEvenements(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent créer un événement.",
    )
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(350)
    return creerEvenementDemo(donnees, utilisateur)
  }

  try {
    const reponse = await api.post('/evenements', {
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      date_debut: new Date(donnees.dateDebut).toISOString(),
      date_fin: new Date(donnees.dateFin).toISOString(),
      lieu: donnees.lieu.trim(),
    })
    return normaliserEvenement(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function modifierEvenement(id, donnees, utilisateur = null) {
  if (utilisateur && !peutGererEvenements(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent modifier un événement.",
    )
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(350)
    const modifie = modifierEvenementDemo(id, donnees)
    if (!modifie) {
      throw new Error('Événement introuvable pour modification.')
    }
    return modifie
  }

  try {
    const reponse = await api.patch(`/evenements/${id}`, {
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      date_debut: new Date(donnees.dateDebut).toISOString(),
      date_fin: new Date(donnees.dateFin).toISOString(),
      lieu: donnees.lieu.trim(),
    })
    return normaliserEvenement(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function archiverEvenement(id, utilisateur = null) {
  if (utilisateur && !peutGererEvenements(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent archiver un événement.",
    )
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(300)
    const archive = archiverEvenementDemo(id)
    if (!archive) {
      throw new Error('Événement introuvable pour archivage.')
    }
    return archive
  }

  try {
    const reponse = await api.patch(`/evenements/${id}/archiver`)
    return normaliserEvenement(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

const eventService = {
  recupererEvenements,
  recupererEvenementParId,
  creerEvenement,
  modifierEvenement,
  archiverEvenement,
}

export default eventService
