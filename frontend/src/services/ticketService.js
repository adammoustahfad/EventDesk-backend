import api, { extraireMessageErreurApi } from './api'
import {
  attendreSimulation,
  extraireCollectionApi,
  extraireIdDepuisIri,
  extraireNomDepuisRelation,
} from './apiHelpers'
import {
  TECHNICIENS_DEMO,
  affecterTicketDemo,
  ajouterCommentaireDemo,
  archiverTicketDemo,
  changerStatutTicketDemo,
  creerTicketDemo,
  listerTicketsDemo,
  modifierTicketDemo,
  recupererCommentairesDemo,
  recupererHistoriqueDemo,
  trouverTicketDemo,
} from './mock/ticketsDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { ROLES, STATUTS_TICKET } from '../utils/constantes'
import {
  creerErreurAccesRefuse,
  estEntreeHistoriqueInterne,
  peutAffecterTicket,
  peutConsulterTicket,
  peutCreerTicket,
  peutModifierTicket,
  peutVoirNotesInternes,
} from '../utils/permissions'

/**
 * Service de gestion des tickets, transitions de workflow, commentaires et historique.
 *
 * RÈGLE D'ARCHITECTURE :
 * - Mode démonstration (VITE_USE_MOCK_API=true) : manipule des données fictives en mémoire.
 * - Mode API (VITE_USE_MOCK_API=false) : appelle les endpoints REST Symfony 7.4 / API Platform 5.1.
 *   Les deux modes ne sont jamais mélangés silencieusement.
 *
 * ENDPOINTS SYMFONY RÉELS (App\Entity\Ticket, Comment, TicketHistory) :
 * - GET   /tickets                       : liste filtrée par TicketAccessExtension
 * - GET   /tickets/{id}                  : détail d'un ticket
 * - POST  /tickets                       : création { title, description, priority, event (IRI) }
 * - PATCH /tickets/{id}                  : modification (application/merge-patch+json)
 * - POST  /tickets/{id}/assign           : affectation { technician: id } (ticket en statut "ouvert")
 * - POST  /tickets/{id}/transition       : transition { transition: "qualifier" | "prendre_en_charge" | "resoudre" | "cloturer" | "rouvrir" }
 * - POST  /tickets/{id}/archive          : archivage logique
 * - GET   /tickets/{id}/comments         : commentaires (notes internes filtrées pour le Client)
 * - POST  /tickets/{id}/comments         : ajout { content, internal }
 * - GET   /tickets/{id}/history          : historique (réservé à l'équipe côté backend)
 * - GET   /users?role=ROLE_TECHNICIEN    : liste des techniciens
 */

function normaliserCodeMajuscule(valeur, repli) {
  if (!valeur || typeof valeur !== 'string') return repli
  return valeur.trim().toUpperCase()
}

// Convertit une transition cible frontend (statuts MAJUSCULES) en nom de transition Symfony Workflow.
function resoudreNomTransitionSymfony(nouveauStatut, statutActuel = null) {
  if (nouveauStatut === STATUTS_TICKET.OUVERT) {
    return statutActuel === STATUTS_TICKET.CLOTURE ? 'rouvrir' : 'qualifier'
  }
  if (nouveauStatut === STATUTS_TICKET.EN_COURS) return 'prendre_en_charge'
  if (nouveauStatut === STATUTS_TICKET.RESOLU) return 'resoudre'
  if (nouveauStatut === STATUTS_TICKET.CLOTURE) return 'cloturer'
  return nouveauStatut.toLowerCase()
}

function normaliserTicket(brut) {
  const id = brut.id ?? extraireIdDepuisIri(brut['@id'])
  const evenementId = extraireIdDepuisIri(
    brut.evenementId ?? brut.event_id ?? brut.evenement ?? brut.event,
  )
  const demandeurId = extraireIdDepuisIri(
    brut.demandeurId ?? brut.demandeur_id ?? brut.demandeur ?? brut.requester,
  )
  const technicienId = extraireIdDepuisIri(
    brut.technicienId ?? brut.technicien_id ?? brut.technicien ?? brut.technician,
  )

  const evenementTitre =
    brut.evenementTitre ??
    extraireNomDepuisRelation(brut.evenement ?? brut.event, '') ??
    ''
  const demandeurNom =
    brut.demandeurNom ??
    extraireNomDepuisRelation(brut.demandeur ?? brut.requester, '') ??
    ''
  const technicienNom =
    brut.technicienNom ??
    extraireNomDepuisRelation(brut.technicien ?? brut.technician, '') ??
    ''

  return {
    id,
    reference: brut.reference ?? `TCK-${id}`,
    titre: brut.titre ?? brut.title ?? '',
    description: brut.description ?? '',
    priorite: normaliserCodeMajuscule(brut.priorite ?? brut.priority, 'MOYENNE'),
    statut: normaliserCodeMajuscule(brut.statut ?? brut.status, 'NOUVEAU'),
    dateCreation: brut.dateCreation ?? brut.date_creation ?? brut.createdAt ?? '',
    echeance: brut.echeance ?? brut.dueAt ?? '',
    dateResolution: brut.dateResolution ?? brut.date_resolution ?? brut.resolvedAt ?? null,
    evenementId,
    evenementTitre: evenementTitre || (evenementId ? `Événement #${evenementId}` : 'Événement'),
    demandeurId,
    demandeurNom: demandeurNom || (demandeurId ? `Utilisateur #${demandeurId}` : 'Demandeur'),
    technicienId,
    technicienNom: technicienNom || (technicienId ? `Technicien #${technicienId}` : null),
    archive: Boolean(brut.archive ?? brut.archived ?? brut.is_archived),
  }
}

function normaliserCommentaire(brut) {
  const auteurId = extraireIdDepuisIri(brut.auteurId ?? brut.auteur_id ?? brut.auteur ?? brut.author)
  const auteurNom =
    brut.auteurNom ?? extraireNomDepuisRelation(brut.auteur ?? brut.author, '') ?? ''

  return {
    id: brut.id ?? extraireIdDepuisIri(brut['@id']),
    ticketId: extraireIdDepuisIri(brut.ticketId ?? brut.ticket_id ?? brut.ticket),
    auteurId,
    auteurNom: auteurNom || (auteurId ? `Utilisateur #${auteurId}` : 'Utilisateur'),
    auteurRole: brut.auteurRole ?? brut.auteur?.role ?? brut.author?.role ?? null,
    contenu: brut.contenu ?? brut.content ?? '',
    estInterne: Boolean(brut.estInterne ?? brut.internal ?? brut.is_internal),
    date: brut.date ?? brut.createdAt ?? '',
  }
}

function normaliserEntreeHistorique(brut) {
  const auteurId = extraireIdDepuisIri(brut.auteurId ?? brut.auteur ?? brut.author)
  const auteurNom =
    brut.auteurNom ?? extraireNomDepuisRelation(brut.auteur ?? brut.author, '') ?? ''
  const actionBrute = brut.action ?? ''
  const actionLibelle =
    actionBrute === 'creation'
      ? 'Création du ticket'
      : actionBrute === 'modification'
        ? 'Modification du ticket'
        : actionBrute

  return {
    id: brut.id ?? extraireIdDepuisIri(brut['@id']),
    ticketId: extraireIdDepuisIri(brut.ticketId ?? brut.ticket_id ?? brut.ticket),
    action: actionLibelle,
    details: brut.details ?? '',
    ancienneValeur: brut.ancienneValeur ?? brut.ancienne_valeur ?? null,
    nouvelleValeur: brut.nouvelleValeur ?? brut.nouvelle_valeur ?? null,
    auteurNom: auteurNom || (auteurId ? `Utilisateur #${auteurId}` : 'Système'),
    auteurRole: brut.auteurRole ?? brut.auteur?.role ?? brut.author?.role ?? null,
    estInterne: estEntreeHistoriqueInterne(brut),
    date: brut.date ?? brut.createdAt ?? '',
  }
}

function construireErreurApi(erreur) {
  const message = erreur.messageUtilisateur || extraireMessageErreurApi(erreur)
  if (erreur?.response?.status === 403) {
    return creerErreurAccesRefuse(message)
  }
  return new Error(message)
}

async function recupererTickets(utilisateur) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(260)
    const tous = listerTicketsDemo()
    if (!utilisateur) return tous
    return tous.filter((ticket) => peutConsulterTicket(utilisateur, ticket))
  }

  try {
    const reponse = await api.get('/tickets')
    const tickets = extraireCollectionApi(reponse.data).map(normaliserTicket)
    return utilisateur ? tickets.filter((ticket) => peutConsulterTicket(utilisateur, ticket)) : tickets
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function recupererTicketParId(id, utilisateur = null) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(220)
    const ticket = trouverTicketDemo(id)
    if (!ticket) {
      throw new Error('Ce ticket est introuvable.')
    }
    if (utilisateur && !peutConsulterTicket(utilisateur, ticket)) {
      throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de consulter ce ticket.")
    }
    return ticket
  }

  try {
    const reponse = await api.get(`/tickets/${id}`)
    const ticket = normaliserTicket(reponse.data)
    if (utilisateur && !peutConsulterTicket(utilisateur, ticket)) {
      throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de consulter ce ticket.")
    }
    return ticket
  } catch (erreur) {
    if (erreur?.accesRefuse) throw erreur
    throw construireErreurApi(erreur)
  }
}

async function creerTicket(donnees, utilisateur) {
  if (utilisateur && !peutCreerTicket(utilisateur)) {
    throw creerErreurAccesRefuse("Votre rôle ne permet pas de créer un nouveau ticket.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(350)
    return creerTicketDemo(donnees, utilisateur)
  }

  try {
    const reponse = await api.post('/tickets', {
      title: donnees.titre.trim(),
      description: donnees.description.trim(),
      priority: String(donnees.priorite ?? 'MOYENNE').toLowerCase(),
      event: `/api/events/${Number(donnees.evenementId)}`,
    })
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function modifierTicket(id, donnees, utilisateur) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(350)
    const existant = trouverTicketDemo(id)
    if (!existant) {
      throw new Error('Ticket introuvable pour modification.')
    }
    if (utilisateur && !peutModifierTicket(utilisateur, existant)) {
      throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de modifier ce ticket.")
    }
    const modifie = modifierTicketDemo(id, donnees, utilisateur)
    if (!modifie) {
      throw new Error('Ticket introuvable pour modification.')
    }
    return modifie
  }

  try {
    // Groupe ticket:update côté Symfony : title, description, priority (minuscule).
    const reponse = await api.patch(`/tickets/${id}`, {
      title: donnees.titre.trim(),
      description: donnees.description.trim(),
      priority: String(donnees.priorite ?? 'MOYENNE').toLowerCase(),
    })
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function affecterTicket(id, technicienId, utilisateur) {
  if (utilisateur && !peutAffecterTicket(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent affecter un ticket.",
    )
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(300)
    const affecte = affecterTicketDemo(id, technicienId, utilisateur)
    if (!affecte) {
      throw new Error('Ticket introuvable pour affectation.')
    }
    return affecte
  }

  try {
    // Endpoint réel App\State\TicketAssignProcessor : POST /api/tickets/{id}/assign { technician: int }
    const reponse = await api.post(`/tickets/${id}/assign`, {
      technician: Number(technicienId),
    })
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

/**
 * Demande une transition de statut au backend (Symfony Workflow).
 */
async function changerStatutTicket(
  id,
  nouveauStatut,
  utilisateur,
  motif = '',
  statutActuel = null,
) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(320)
    return changerStatutTicketDemo(id, nouveauStatut, utilisateur, motif)
  }

  try {
    const transition = resoudreNomTransitionSymfony(nouveauStatut, statutActuel)
    // Endpoint réel App\State\TicketTransitionProcessor : POST /api/tickets/{id}/transition
    const reponse = await api.post(`/tickets/${id}/transition`, {
      transition,
      motif: motif.trim() || undefined,
    })
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function archiverTicket(id, utilisateur) {
  if (utilisateur && !peutAffecterTicket(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent archiver un ticket.",
    )
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(300)
    const archive = archiverTicketDemo(id, utilisateur)
    if (!archive) {
      throw new Error('Ticket introuvable pour archivage.')
    }
    return archive
  }

  try {
    // Endpoint réel App\State\TicketArchiveProcessor : POST /api/tickets/{id}/archive
    const reponse = await api.post(`/tickets/${id}/archive`, {})
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function recupererCommentaires(ticketId, utilisateur) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(180)
    return recupererCommentairesDemo(ticketId, utilisateur)
  }

  try {
    const reponse = await api.get(`/tickets/${ticketId}/comments`)
    const commentaires = extraireCollectionApi(reponse.data).map(normaliserCommentaire)
    // Défense en profondeur : aucune note interne ne doit jamais être exposée au Client.
    if (utilisateur && !peutVoirNotesInternes(utilisateur)) {
      return commentaires.filter((commentaire) => !commentaire.estInterne)
    }
    return commentaires
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function ajouterCommentaire(ticketId, contenu, estInterne, utilisateur) {
  const estInterneAutorise = peutVoirNotesInternes(utilisateur) ? Boolean(estInterne) : false

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(280)
    return ajouterCommentaireDemo(ticketId, contenu, estInterneAutorise, utilisateur)
  }

  try {
    // Endpoint réel App\Entity\Comment : POST /api/tickets/{id}/comments { content, internal }
    const reponse = await api.post(`/tickets/${ticketId}/comments`, {
      content: contenu.trim(),
      internal: estInterneAutorise,
    })
    return normaliserCommentaire(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

async function recupererHistorique(ticketId, utilisateur) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(180)
    return recupererHistoriqueDemo(ticketId, utilisateur)
  }

  try {
    const reponse = await api.get(`/tickets/${ticketId}/history`)
    const entrees = extraireCollectionApi(reponse.data).map(normaliserEntreeHistorique)
    // Défense en profondeur : masque toute trace de note interne pour le rôle Client.
    if (utilisateur && !peutVoirNotesInternes(utilisateur)) {
      return entrees.filter((entree) => !estEntreeHistoriqueInterne(entree))
    }
    return entrees
  } catch (erreur) {
    // Côté Symfony, TicketHistoryProvider réserve GET /tickets/{id}/history à l'équipe (404 pour Client).
    if (
      utilisateur?.role === ROLES.CLIENT &&
      (erreur?.response?.status === 404 || erreur?.response?.status === 403)
    ) {
      return []
    }
    throw construireErreurApi(erreur)
  }
}

async function recupererTechniciens(utilisateur = null) {
  if (utilisateur && !peutAffecterTicket(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent consulter la liste des techniciens pour affectation.",
    )
  }

  if (MODE_DEMONSTRATION) {
    return TECHNICIENS_DEMO
  }

  try {
    const reponse = await api.get('/users', { params: { role: ROLES.TECHNICIEN } })
    return extraireCollectionApi(reponse.data)
      .filter((u) => (u.active ?? u.actif ?? true) !== false)
      .map((u) => ({
        id: u.id ?? extraireIdDepuisIri(u['@id']),
        nom: u.nom ?? u.name ?? u.email ?? 'Technicien',
        specialite: u.specialite ?? u.departement ?? u.email ?? '',
      }))
  } catch (erreur) {
    // Côté Symfony, GET /api/users exige actuellement ROLE_ADMIN (403 pour Organisateur) :
    // on renvoie [] sans bloquer le chargement des tickets.
    if (erreur?.response?.status === 403) {
      return []
    }
    throw construireErreurApi(erreur)
  }
}

const ticketService = {
  recupererTickets,
  recupererTicketParId,
  creerTicket,
  modifierTicket,
  affecterTicket,
  changerStatutTicket,
  archiverTicket,
  recupererCommentaires,
  ajouterCommentaire,
  recupererHistorique,
  recupererTechniciens,
}

export default ticketService
