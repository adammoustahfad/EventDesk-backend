import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation, extraireCollectionApi } from './apiHelpers'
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
import { ROLES } from '../utils/constantes'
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
 * - Mode API (VITE_USE_MOCK_API=false) : appelle les endpoints REST Symfony / API Platform.
 *   Les deux modes ne sont jamais mélangés silencieusement.
 *
 * RÈGLE DE CLOISONNEMENT RBAC (défense en profondeur côté frontend, doublée par les
 * Security Voters Symfony côté serveur) :
 * - Client : uniquement ses propres tickets actifs, zéro visibilité/création de notes internes.
 * - Technicien : uniquement ses tickets affectés actifs ; transitions AFFECTE → EN_COURS → RESOLU.
 * - Organisateur / Admin : tous les tickets ; affectation/archivage ; réouverture CLOTURE → OUVERT (Organisateur).
 *
 * ENDPOINTS SYMFONY ATTENDUS (à confirmer avec l'équipe backend) :
 * - GET   /tickets                       : liste des tickets (filtrée par rôle côté Symfony)
 * - GET   /tickets/{id}                  : détail d'un ticket (403 si non autorisé)
 * - POST  /tickets                       : création (Client, Organisateur, Admin)
 * - PATCH /tickets/{id}                  : modification d'un ticket non clôturé
 * - PATCH /tickets/{id}/affecter         : affectation à un technicien (Organisateur / Admin)
 * - PATCH /tickets/{id}/statut           : transition validée par Symfony Workflow
 * - PATCH /tickets/{id}/archiver         : archivage (pas de suppression définitive)
 * - GET   /tickets/{id}/commentaires     : commentaires (Symfony masque is_internal au Client)
 * - POST  /tickets/{id}/commentaires     : ajout d'un commentaire public ou note interne
 * - GET   /tickets/{id}/historique       : journal des modifications (notes internes masquées au Client)
 * - GET   /utilisateurs?role=ROLE_TECHNICIEN : liste minimale des techniciens (Organisateur / Admin)
 */

function normaliserTicket(brut) {
  return {
    id: brut.id,
    reference: brut.reference ?? `TCK-${brut.id}`,
    titre: brut.titre ?? '',
    description: brut.description ?? '',
    priorite: brut.priorite ?? 'MOYENNE',
    statut: brut.statut ?? 'NOUVEAU',
    dateCreation: brut.dateCreation ?? brut.date_creation ?? brut.createdAt ?? '',
    echeance: brut.echeance ?? '',
    dateResolution: brut.dateResolution ?? brut.date_resolution ?? null,
    evenementId: brut.evenementId ?? brut.event_id ?? brut.evenement?.id ?? null,
    evenementTitre: brut.evenementTitre ?? brut.evenement?.titre ?? 'Événement',
    demandeurId: brut.demandeurId ?? brut.demandeur_id ?? brut.demandeur?.id ?? null,
    demandeurNom: brut.demandeurNom ?? brut.demandeur?.nom ?? 'Demandeur',
    technicienId: brut.technicienId ?? brut.technicien_id ?? brut.technicien?.id ?? null,
    technicienNom: brut.technicienNom ?? brut.technicien?.nom ?? null,
    archive: Boolean(brut.archive ?? brut.is_archived),
  }
}

function normaliserCommentaire(brut) {
  return {
    id: brut.id,
    ticketId: brut.ticketId ?? brut.ticket_id ?? null,
    auteurId: brut.auteurId ?? brut.auteur_id ?? brut.auteur?.id ?? null,
    auteurNom: brut.auteurNom ?? brut.auteur?.nom ?? 'Utilisateur',
    auteurRole: brut.auteurRole ?? brut.auteur?.role ?? ROLES.CLIENT,
    contenu: brut.contenu ?? '',
    estInterne: Boolean(brut.estInterne ?? brut.is_internal),
    date: brut.date ?? brut.createdAt ?? '',
  }
}

function normaliserEntreeHistorique(brut) {
  return {
    id: brut.id,
    ticketId: brut.ticketId ?? brut.ticket_id ?? null,
    action: brut.action ?? '',
    details: brut.details ?? '',
    ancienneValeur: brut.ancienneValeur ?? brut.ancienne_valeur ?? null,
    nouvelleValeur: brut.nouvelleValeur ?? brut.nouvelle_valeur ?? null,
    auteurNom: brut.auteurNom ?? brut.auteur?.nom ?? 'Système',
    auteurRole: brut.auteurRole ?? brut.auteur?.role ?? null,
    estInterne: estEntreeHistoriqueInterne(brut),
    date: brut.date ?? '',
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
    // Cloisonnement strict sur accès direct par URL (/tickets/:id) :
    // un Client ne voit que ses tickets, un Technicien uniquement ceux qui lui sont affectés.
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
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      priorite: donnees.priorite,
      event_id: Number(donnees.evenementId),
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
    const reponse = await api.patch(`/tickets/${id}`, {
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      priorite: donnees.priorite,
      event_id: Number(donnees.evenementId),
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
    const reponse = await api.patch(`/tickets/${id}/affecter`, {
      technicien_id: Number(technicienId),
    })
    return normaliserTicket(reponse.data)
  } catch (erreur) {
    throw construireErreurApi(erreur)
  }
}

/**
 * Demande une transition de statut au backend (Symfony Workflow).
 */
async function changerStatutTicket(id, nouveauStatut, utilisateur, motif = '') {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(320)
    return changerStatutTicketDemo(id, nouveauStatut, utilisateur, motif)
  }

  try {
    const reponse = await api.patch(`/tickets/${id}/statut`, {
      statut: nouveauStatut,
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
    const reponse = await api.patch(`/tickets/${id}/archiver`)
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
    const reponse = await api.get(`/tickets/${ticketId}/commentaires`)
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
    const reponse = await api.post(`/tickets/${ticketId}/commentaires`, {
      contenu: contenu.trim(),
      is_internal: estInterneAutorise,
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
    const reponse = await api.get(`/tickets/${ticketId}/historique`)
    const entrees = extraireCollectionApi(reponse.data).map(normaliserEntreeHistorique)
    // Défense en profondeur : masque toute trace de note interne pour le rôle Client.
    if (utilisateur && !peutVoirNotesInternes(utilisateur)) {
      return entrees.filter((entree) => !estEntreeHistoriqueInterne(entree))
    }
    return entrees
  } catch (erreur) {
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
    const reponse = await api.get('/utilisateurs', { params: { role: ROLES.TECHNICIEN } })
    return extraireCollectionApi(reponse.data)
  } catch (erreur) {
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
