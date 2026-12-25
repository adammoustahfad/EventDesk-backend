import { ROLES, STATUTS_TICKET } from './constantes'

/**
 * Règles d'autorisation et redirections selon le rôle (côté frontend).
 *
 * RAPPEL DE SÉCURITÉ :
 * Les vérifications ci-dessous servent uniquement à cloisonner l'interface
 * (navigation, redirections, accès direct URL, affichage des actions et mode démo).
 * Elles ne remplacent JAMAIS les contrôles d'accès côté Symfony (JWT + Security Voters / IsGranted).
 */

const TOUS_LES_ROLES = Object.values(ROLES)

/**
 * Page d'accueil par défaut vers laquelle un utilisateur est redirigé
 * juste après sa connexion, selon son rôle métier.
 */
export const ROUTES_ACCUEIL_PAR_ROLE = {
  [ROLES.CLIENT]: '/evenements',
  [ROLES.TECHNICIEN]: '/tickets',
  [ROLES.ORGANISATEUR]: '/tableau-de-bord',
  [ROLES.ADMINISTRATEUR]: '/tableau-de-bord',
}

/**
 * Rôles autorisés pour chaque section principale de l'application.
 * Aligné sur le cahier des charges (Cahier_des_charges_EventDesk_UML) et sur la sidebar.
 */
export const ROLES_PAR_ROUTE = {
  '/tableau-de-bord': TOUS_LES_ROLES,
  '/evenements': [ROLES.CLIENT, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  '/tickets': TOUS_LES_ROLES,
  '/utilisateurs': [ROLES.ADMINISTRATEUR],
  '/parametres': [ROLES.ADMINISTRATEUR],
  '/notifications': TOUS_LES_ROLES,
  '/profil': TOUS_LES_ROLES,
}

/**
 * Retourne la page d'accueil associée à un rôle.
 */
export function recupererRouteAccueilPourRole(role) {
  return ROUTES_ACCUEIL_PAR_ROLE[role] ?? '/tableau-de-bord'
}

/**
 * Vérifie si l'utilisateur possède au moins un des rôles requis.
 * Si aucun rôle n'est exigé (liste vide ou absente), tout utilisateur connecté est autorisé.
 */
export function verifierAutorisation(utilisateur, rolesAutorises) {
  if (!utilisateur) return false
  if (!rolesAutorises || rolesAutorises.length === 0) return true

  return rolesAutorises.includes(utilisateur.role)
}

/**
 * Vérifie si un chemin (ex. "/utilisateurs") est autorisé pour un utilisateur donné.
 * Utile après connexion pour savoir si on peut renvoyer l'utilisateur vers la page
 * qu'il essayait d'ouvrir avant d'être redirigé vers /connexion.
 */
export function peutAccederAuChemin(utilisateur, chemin) {
  if (!utilisateur || !chemin) return false

  // On récupère le premier segment de l'URL (ex. "/tickets/12" -> "/tickets").
  const prefixe = `/${chemin.split('/').filter(Boolean)[0] ?? ''}`
  const rolesRequis = ROLES_PAR_ROUTE[prefixe]

  if (!rolesRequis) return true
  return verifierAutorisation(utilisateur, rolesRequis)
}

// ---------------------------------------------------------------------------
// Règles métier EventDesk (cahier des charges §2 & §3.3)
// ---------------------------------------------------------------------------

// Seul l'Administrateur gère les utilisateurs, inscriptions et rôles (/utilisateurs).
export function peutGererUtilisateurs(utilisateur) {
  return verifierAutorisation(utilisateur, [ROLES.ADMINISTRATEUR])
}

// Seul l'Administrateur configure les paramètres SLA et workflow (/parametres).
export function peutConfigurerParametres(utilisateur) {
  return verifierAutorisation(utilisateur, [ROLES.ADMINISTRATEUR])
}

// Seuls l'Administrateur et l'Organisateur peuvent affecter ou archiver un ticket.
export function peutAffecterTicket(utilisateur) {
  return verifierAutorisation(utilisateur, [ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR])
}

// Les notes internes ne sont JAMAIS visibles ni créables par le Client / Participant.
export function peutVoirNotesInternes(utilisateur) {
  return verifierAutorisation(utilisateur, [
    ROLES.TECHNICIEN,
    ROLES.ORGANISATEUR,
    ROLES.ADMINISTRATEUR,
  ])
}

// Le Technicien n'a pas accès au module Événements (/evenements).
export function peutConsulterEvenements(utilisateur) {
  return verifierAutorisation(utilisateur, [
    ROLES.CLIENT,
    ROLES.ORGANISATEUR,
    ROLES.ADMINISTRATEUR,
  ])
}

// Seul l'Organisateur (et l'Administrateur) crée/modifie/archive des événements.
export function peutGererEvenements(utilisateur) {
  return verifierAutorisation(utilisateur, [ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR])
}

/**
 * Vérifie si l'utilisateur peut consulter la fiche d'un événement précis.
 * - Organisateur / Admin : tous les événements (actifs et archivés).
 * - Client / Participant : uniquement les événements actifs en lecture seule.
 * - Technicien : aucun accès au module Événements.
 */
export function peutConsulterEvenement(utilisateur, evenement) {
  if (!utilisateur || !evenement) return false
  if (peutGererEvenements(utilisateur)) return true
  if (utilisateur.role === ROLES.CLIENT) return !evenement.archive
  return false
}

// Le Client, l'Organisateur et l'Administrateur peuvent créer un ticket (jamais le Technicien).
export function peutCreerTicket(utilisateur) {
  return verifierAutorisation(utilisateur, [
    ROLES.CLIENT,
    ROLES.ORGANISATEUR,
    ROLES.ADMINISTRATEUR,
  ])
}

/**
 * Vérifie si l'utilisateur connecté est autorisé à consulter un ticket précis :
 * - Organisateur / Admin : accès complet à tous les tickets.
 * - Technicien : uniquement les tickets actifs qui lui sont affectés.
 * - Client / Participant : uniquement ses propres tickets actifs.
 */
export function peutConsulterTicket(utilisateur, ticket) {
  if (!utilisateur || !ticket) return false

  if (utilisateur.role === ROLES.ORGANISATEUR || utilisateur.role === ROLES.ADMINISTRATEUR) {
    return true
  }

  if (ticket.archive) return false

  if (utilisateur.role === ROLES.CLIENT) {
    return Number(ticket.demandeurId) === Number(utilisateur.id)
  }

  if (utilisateur.role === ROLES.TECHNICIEN) {
    return (
      ticket.technicienId !== null &&
      ticket.technicienId !== undefined &&
      Number(ticket.technicienId) === Number(utilisateur.id)
    )
  }

  return false
}

/**
 * Vérifie si l'utilisateur connecté peut modifier les champs généraux d'un ticket :
 * - Jamais modifiable s'il est clôturé ou archivé (règle métier §3.3).
 * - Organisateur / Admin : peuvent modifier les tickets actifs non clôturés.
 * - Client : peut modifier son propre ticket tant qu'il est Nouveau ou Ouvert.
 * - Technicien : modifie uniquement le statut via le workflow et les commentaires.
 */
export function peutModifierTicket(utilisateur, ticket) {
  if (!utilisateur || !ticket) return false
  if (ticket.archive || ticket.statut === STATUTS_TICKET.CLOTURE) return false

  if (utilisateur.role === ROLES.ORGANISATEUR || utilisateur.role === ROLES.ADMINISTRATEUR) {
    return true
  }

  if (utilisateur.role === ROLES.CLIENT) {
    return (
      Number(ticket.demandeurId) === Number(utilisateur.id) &&
      (ticket.statut === STATUTS_TICKET.NOUVEAU || ticket.statut === STATUTS_TICKET.OUVERT)
    )
  }

  return false
}

/**
 * Détecte si une entrée d'historique concerne une note interne réservée à l'équipe.
 * Utilisé en défense en profondeur pour ne jamais exposer de trace de note interne au Client.
 */
export function estEntreeHistoriqueInterne(entree) {
  if (!entree) return false
  if (Boolean(entree.estInterne) || Boolean(entree.is_internal)) return true
  return /note\s+interne|internal\s+note/i.test(String(entree.action ?? ''))
}

/**
 * Construit une erreur d'accès refusé standardisée (status 403 + indicateur accesRefuse)
 * exploitée par les pages de détail pour rediriger immédiatement vers /acces-refuse.
 */
export function creerErreurAccesRefuse(
  message = "Vous n'avez pas les droits nécessaires pour accéder à cette ressource.",
) {
  const erreur = new Error(message)
  erreur.status = 403
  erreur.accesRefuse = true
  return erreur
}
