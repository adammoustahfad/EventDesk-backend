import api, { extraireMessageErreurApi } from './api'
import {
  attendreSimulation,
  extraireCollectionApi,
  extraireIdDepuisIri,
  extraireNomDepuisRelation,
} from './apiHelpers'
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
 * - Mode API (VITE_USE_MOCK_API=false) : communique avec Symfony 7.4 / API Platform 5.1.
 *   Les deux modes ne sont jamais mélangés silencieusement.
 *
 * ENDPOINTS SYMFONY RÉELS (App\Entity\Event) :
 * - GET   /events                  : liste des événements (paginée)
 * - GET   /events/{id}             : détail d'un événement
 * - POST  /events                  : création (ROLE_ORGANISATEUR / ROLE_ADMIN)
 * - PATCH /events/{id}             : modification partielle (application/merge-patch+json)
 * - POST  /events/{id}/archive     : archivage logique (pas de DELETE)
 */

// Normalise un événement retourné par API Platform (champs anglais Event.php ou français).
function normaliserEvenement(brut) {
  const dateDebut = brut.dateDebut ?? brut.date_debut ?? brut.date ?? ''
  const dateFin = brut.dateFin ?? brut.date_fin ?? brut.date ?? dateDebut
  const organisateurId = extraireIdDepuisIri(
    brut.organisateurId ?? brut.organisateur_id ?? brut.organisateur ?? brut.organizer,
  )
  const organisateurNom =
    brut.organisateurNom ??
    extraireNomDepuisRelation(brut.organisateur ?? brut.organizer, '') ??
    ''

  return {
    id: brut.id ?? extraireIdDepuisIri(brut['@id']),
    titre: brut.titre ?? brut.name ?? '',
    description: brut.description ?? '',
    dateDebut,
    dateFin,
    lieu: brut.lieu ?? brut.location ?? '',
    capacite: brut.capacite ?? brut.capacity ?? 0,
    prix: brut.prix ?? brut.price ?? 0,
    organisateurId,
    organisateurNom:
      organisateurNom || (organisateurId ? `Organisateur #${organisateurId}` : 'Organisateur'),
    archive: Boolean(brut.archive ?? brut.archived ?? brut.is_archived),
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
    const reponse = await api.get('/events')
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
    const reponse = await api.get(`/events/${id}`)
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
    const corps = {
      name: donnees.titre.trim(),
      description: donnees.description.trim(),
      location: donnees.lieu.trim(),
      date: new Date(donnees.dateDebut).toISOString(),
      capacity: Number(donnees.capacite ?? 0),
      price: Number(donnees.prix ?? 0),
    }
    // App\Entity\Event exige l'IRI de l'organisateur (organizer nullable: false).
    if (utilisateur?.id) {
      corps.organizer = `/api/users/${utilisateur.id}`
    }

    const reponse = await api.post('/events', corps)
    const cree = normaliserEvenement(reponse.data)
    return utilisateur?.nom && cree.organisateurId === utilisateur.id
      ? { ...cree, organisateurNom: utilisateur.nom }
      : cree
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
    const reponse = await api.patch(`/events/${id}`, {
      name: donnees.titre.trim(),
      description: donnees.description.trim(),
      location: donnees.lieu.trim(),
      date: new Date(donnees.dateDebut).toISOString(),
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
    // Endpoint dédié App\Entity\Event : POST /api/events/{id}/archive
    const reponse = await api.post(`/events/${id}/archive`, {})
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
