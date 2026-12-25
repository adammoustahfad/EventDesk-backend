import { traduire } from '@/i18n/traduction'

/**
 * Constantes métier d'EventDesk.
 *
 * Ces valeurs viennent du cahier des charges (rôles, statuts, priorités, SLA).
 * Les codes techniques (ex. "ROLE_ADMIN", "NOUVEAU") ne sont JAMAIS traduits :
 * seuls les libellés affichés à l'utilisateur s'adaptent à la langue active (FR / EN).
 */

// ---------------------------------------------------------------------------
// Rôles des utilisateurs
// ---------------------------------------------------------------------------

export const ROLES = {
  CLIENT: 'ROLE_CLIENT',
  TECHNICIEN: 'ROLE_TECHNICIEN',
  ORGANISATEUR: 'ROLE_ORGANISATEUR',
  ADMINISTRATEUR: 'ROLE_ADMIN',
}

// Texte affiché à l'écran pour chaque rôle.
export const LIBELLES_ROLES = {
  [ROLES.CLIENT]: 'Client / Participant',
  [ROLES.TECHNICIEN]: 'Technicien',
  [ROLES.ORGANISATEUR]: 'Organisateur',
  [ROLES.ADMINISTRATEUR]: 'Administrateur',
}

// ---------------------------------------------------------------------------
// Statuts d'un ticket (workflow)
// ---------------------------------------------------------------------------

export const STATUTS_TICKET = {
  NOUVEAU: 'NOUVEAU',
  OUVERT: 'OUVERT',
  AFFECTE: 'AFFECTE',
  EN_COURS: 'EN_COURS',
  RESOLU: 'RESOLU',
  CLOTURE: 'CLOTURE',
}

// Ordre des étapes du workflow : Nouveau → Ouvert → Affecté → En cours → Résolu → Clôturé.
// Sert à construire la timeline visuelle du ticket.
export const ORDRE_WORKFLOW = [
  STATUTS_TICKET.NOUVEAU,
  STATUTS_TICKET.OUVERT,
  STATUTS_TICKET.AFFECTE,
  STATUTS_TICKET.EN_COURS,
  STATUTS_TICKET.RESOLU,
  STATUTS_TICKET.CLOTURE,
]

export const LIBELLES_STATUTS = {
  [STATUTS_TICKET.NOUVEAU]: 'Nouveau',
  [STATUTS_TICKET.OUVERT]: 'Ouvert',
  [STATUTS_TICKET.AFFECTE]: 'Affecté',
  [STATUTS_TICKET.EN_COURS]: 'En cours',
  [STATUTS_TICKET.RESOLU]: 'Résolu',
  [STATUTS_TICKET.CLOTURE]: 'Clôturé',
}

// ---------------------------------------------------------------------------
// Priorités et délais SLA
// ---------------------------------------------------------------------------

export const PRIORITES = {
  CRITIQUE: 'CRITIQUE',
  HAUTE: 'HAUTE',
  MOYENNE: 'MOYENNE',
  BASSE: 'BASSE',
}

export const LIBELLES_PRIORITES = {
  [PRIORITES.CRITIQUE]: 'Critique',
  [PRIORITES.HAUTE]: 'Haute',
  [PRIORITES.MOYENNE]: 'Moyenne',
  [PRIORITES.BASSE]: 'Basse',
}

// Délais cibles de résolution (en heures) définis par le cahier des charges.
// Attention : l'échéance officielle est calculée par le backend. Ces valeurs
// servent uniquement à l'affichage (ex. légendes, valeurs par défaut).
export const DELAIS_SLA_EN_HEURES = {
  [PRIORITES.CRITIQUE]: 2,
  [PRIORITES.HAUTE]: 8,
  [PRIORITES.MOYENNE]: 24,
  [PRIORITES.BASSE]: 72,
}

// ---------------------------------------------------------------------------
// Helpers de libellés localisés (FR / EN) sans altérer les codes techniques
// ---------------------------------------------------------------------------

export function obtenirLibelleRole(role, langue = 'fr') {
  if (!role) return ''
  const cle = `commun.roles.${role}`
  const traduit = traduire(cle, langue)
  return traduit === cle ? (LIBELLES_ROLES[role] ?? role) : traduit
}

export function obtenirLibelleStatut(statut, langue = 'fr') {
  if (!statut) return ''
  const cle = `workflow.statuts.${statut}`
  const traduit = traduire(cle, langue)
  return traduit === cle ? (LIBELLES_STATUTS[statut] ?? statut) : traduit
}

export function obtenirLibellePriorite(priorite, langue = 'fr') {
  if (!priorite) return ''
  const cle = `priorites.${priorite}`
  const traduit = traduire(cle, langue)
  return traduit === cle ? (LIBELLES_PRIORITES[priorite] ?? priorite) : traduit
}
