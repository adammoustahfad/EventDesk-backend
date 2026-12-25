import { CheckCircle2, FolderOpen, Lock, PlayCircle, Unlock } from 'lucide-react'
import { traduire } from '@/i18n/traduction'
import { ROLES, STATUTS_TICKET } from './constantes'

/**
 * Règles du workflow des tickets EventDesk côté frontend :
 *   Nouveau → Ouvert → Affecté → En cours → Résolu → Clôturé
 *   (+ réouverture d'un ticket Clôturé → Ouvert réservée à l'Organisateur).
 *
 * IMPORTANT — SÉCURITÉ :
 * Le frontend n'autorise jamais arbitrairement une transition et ne présente
 * que les actions prévues par le cahier des charges. Le composant Symfony Workflow
 * côté backend reste seul responsable de la validation définitive.
 */

const PILOTES = [ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR]
const EQUIPE_INTERVENTION = [ROLES.TECHNICIEN, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR]

/**
 * Matrice complète des transitions autorisées par statut d'origine et par rôle.
 * Sert à la fois pour les boutons d'action sur un ticket et pour la vue
 * de documentation/paramétrage dans l'espace Administrateur.
 */
export const TRANSITIONS_WORKFLOW = [
  {
    cle: 'ouvrir',
    depuis: STATUTS_TICKET.NOUVEAU,
    vers: STATUTS_TICKET.OUVERT,
    libelle: 'Qualifier et ouvrir',
    description: 'Valide la prise en compte du ticket avant son affectation.',
    icone: FolderOpen,
    variante: 'default',
    rolesAutorises: PILOTES,
    demanderConfirmation: false,
  },
  {
    cle: 'demarrer',
    depuis: STATUTS_TICKET.AFFECTE,
    vers: STATUTS_TICKET.EN_COURS,
    libelle: "Démarrer l'intervention",
    description: 'Indique que le technicien travaille activement sur le ticket.',
    icone: PlayCircle,
    variante: 'default',
    rolesAutorises: EQUIPE_INTERVENTION,
    demanderConfirmation: false,
  },
  {
    cle: 'resoudre',
    depuis: STATUTS_TICKET.EN_COURS,
    vers: STATUTS_TICKET.RESOLU,
    libelle: 'Marquer comme résolu',
    description: 'Signale que le problème est corrigé et prêt pour validation client.',
    icone: CheckCircle2,
    variante: 'default',
    rolesAutorises: EQUIPE_INTERVENTION,
    demanderConfirmation: true,
    titreConfirmation: 'Marquer ce ticket comme résolu ?',
    messageConfirmation:
      'Le demandeur sera informé que le problème est résolu et pourra valider la clôture.',
    motifOptionnel: true,
    libelleMotif: 'Résumé de la solution (optionnel)',
  },
  {
    cle: 'cloturer',
    depuis: STATUTS_TICKET.RESOLU,
    vers: STATUTS_TICKET.CLOTURE,
    libelle: 'Valider la clôture',
    description: 'Verrouille définitivement le ticket (réouverture par organisateur uniquement).',
    icone: Lock,
    variante: 'default',
    rolesAutorises: [ROLES.CLIENT, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
    demanderConfirmation: true,
    titreConfirmation: 'Valider la clôture du ticket ?',
    messageConfirmation:
      'Une fois clôturé, le ticket sera verrouillé. Seul un organisateur pourra le réouvrir si besoin.',
  },
  {
    cle: 'reouvrir',
    depuis: STATUTS_TICKET.CLOTURE,
    vers: STATUTS_TICKET.OUVERT,
    libelle: 'Réouvrir le ticket',
    description: 'Déverrouille un ticket clôturé (action réservée à l’organisateur).',
    icone: Unlock,
    variante: 'outline',
    rolesAutorises: [ROLES.ORGANISATEUR],
    demanderConfirmation: true,
    titreConfirmation: 'Réouvrir ce ticket clôturé ?',
    messageConfirmation:
      'Le ticket repassera au statut « Ouvert » et pourra de nouveau être traité et commenté.',
    motifObligatoire: true,
    libelleMotif: 'Motif de la réouverture',
  },
]

/**
 * Retourne les transitions autorisées pour un ticket et un utilisateur donnés.
 * Ne propose aucune transition si le ticket est archivé.
 */
export function recupererTransitionsPossibles(ticket, utilisateur) {
  if (!ticket || !utilisateur || ticket.archive) return []

  return TRANSITIONS_WORKFLOW.filter((transition) => {
    if (transition.depuis !== ticket.statut) return false
    if (!transition.rolesAutorises.includes(utilisateur.role)) return false

    // Un Client ne peut clôturer que ses propres tickets.
    if (utilisateur.role === ROLES.CLIENT && ticket.demandeurId !== utilisateur.id) {
      return false
    }

    // Un Technicien ne peut faire avancer que les tickets qui lui sont affectés.
    if (utilisateur.role === ROLES.TECHNICIEN && ticket.technicienId !== utilisateur.id) {
      return false
    }

    return true
  })
}

/**
 * Vérifie si le passage d'un ticket vers un statut cible est autorisé pour cet utilisateur.
 */
export function estTransitionAutorisee(ticket, nouveauStatut, utilisateur) {
  return recupererTransitionsPossibles(ticket, utilisateur).some(
    (transition) => transition.vers === nouveauStatut,
  )
}

/**
 * Retourne une transition du workflow avec ses libellés traduits dans la langue active (FR / EN)
 * sans modifier les statuts techniques `depuis` / `vers`.
 */
export function traduireTransitionWorkflow(transition, langue = 'fr') {
  if (!transition) return null
  const prefixe = `workflow.transitions.${transition.cle}`
  const lire = (champ, fallback) => {
    const cle = `${prefixe}.${champ}`
    const traduit = traduire(cle, langue)
    return traduit === cle ? fallback : traduit
  }

  return {
    ...transition,
    libelle: lire('libelle', transition.libelle),
    description: lire('description', transition.description),
    titreConfirmation: transition.titreConfirmation
      ? lire('titreConfirmation', transition.titreConfirmation)
      : undefined,
    messageConfirmation: transition.messageConfirmation
      ? lire('messageConfirmation', transition.messageConfirmation)
      : undefined,
    libelleMotif: transition.libelleMotif
      ? lire('libelleMotif', transition.libelleMotif)
      : undefined,
  }
}
