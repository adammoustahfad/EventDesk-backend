import { ROLES } from '../../utils/constantes'

/**
 * Notifications FICTIVES réservées au MODE DÉMONSTRATION (VITE_USE_MOCK_API=true).
 * Couvrent les 4 événements majeurs du cahier des charges (§3.2) :
 * ticket créé, ticket affecté, changement de statut et alerte SLA.
 */

function ilYaMinutes(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString()
}

const NOTIFICATIONS_INITIALES = [
  {
    id: 1,
    type: 'ALERTE_SLA',
    titre: 'Alerte dépassement SLA',
    message: 'Le ticket TCK-2026-102 (Micro sans fil scène B) a dépassé son délai cible de 2 h.',
    lue: false,
    dateEnvoi: ilYaMinutes(12),
    lien: '/tickets/102',
    // Ticket 102 affecté à Omar Tazi (pas au technicien démo Yassine Idrissi).
    rolesCibles: [ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 2,
    type: 'TICKET_AFFECTE',
    titre: 'Ticket affecté',
    message: 'Le ticket TCK-2026-110 (Sonorisation saturée) a été affecté à Yassine Idrissi.',
    lue: false,
    dateEnvoi: ilYaMinutes(38),
    lien: '/tickets/110',
    rolesCibles: [ROLES.TECHNICIEN, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 3,
    type: 'STATUT_CHANGE',
    titre: 'Ticket résolu — validation attendue',
    message: 'Le ticket TCK-2026-107 (Câble HDMI salle 2) est passé au statut « Résolu ». Vous pouvez valider sa clôture.',
    lue: false,
    dateEnvoi: ilYaMinutes(95),
    lien: '/tickets/107',
    rolesCibles: [ROLES.CLIENT, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 4,
    type: 'TICKET_CREE',
    titre: 'Nouveau ticket signalé',
    message: 'Karim Alaoui a créé le ticket TCK-2026-104 (Badge visiteur non reconnu) sur Forum Ingénierie 3IIR.',
    lue: false,
    dateEnvoi: ilYaMinutes(110),
    lien: '/tickets/104',
    rolesCibles: [ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 5,
    type: 'COMMENTAIRE',
    titre: 'Nouveau commentaire public',
    message: 'Yassine Idrissi a répondu sur le ticket TCK-2026-101 (Panne vidéoprojecteur).',
    lue: true,
    dateEnvoi: ilYaMinutes(145),
    lien: '/tickets/101',
    rolesCibles: [ROLES.CLIENT, ROLES.TECHNICIEN, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 6,
    type: 'ALERTE_SLA',
    titre: 'Échéance SLA proche (75 %)',
    message: 'Il reste moins de 45 minutes pour résoudre le ticket TCK-2026-101 (priorité Critique).',
    lue: true,
    dateEnvoi: ilYaMinutes(210),
    lien: '/tickets/101',
    rolesCibles: [ROLES.TECHNICIEN, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
  {
    id: 7,
    type: 'STATUT_CHANGE',
    titre: 'Ticket clôturé',
    message: 'Le ticket TCK-2026-108 (Signalétique 2e étage) a été clôturé et verrouillé.',
    lue: true,
    dateEnvoi: ilYaMinutes(620),
    lien: '/tickets/108',
    // Ticket 108 affecté à Nadia Benali (demandeur Karim Alaoui).
    rolesCibles: [ROLES.CLIENT, ROLES.ORGANISATEUR, ROLES.ADMINISTRATEUR],
  },
]

let notificationsMemoire = NOTIFICATIONS_INITIALES.map((n) => ({ ...n }))
let prochainIdNotif = 100

export function listerNotificationsDemo(role) {
  return notificationsMemoire
    .filter((n) => !role || n.rolesCibles.includes(role))
    .map((n) => ({ ...n }))
}

export function marquerCommeLueDemo(id) {
  notificationsMemoire = notificationsMemoire.map((n) =>
    n.id === Number(id) ? { ...n, lue: true } : n,
  )
}

export function marquerToutesLuesDemo(role) {
  notificationsMemoire = notificationsMemoire.map((n) =>
    !role || n.rolesCibles.includes(role) ? { ...n, lue: true } : n,
  )
}

/**
 * Crée une nouvelle notification simulée (pour démontrer l'arrivée en direct façon Mercure).
 */
export function creerNotificationSimuleeDemo(role) {
  const nouvelle = {
    id: prochainIdNotif,
    type: 'ALERTE_SLA',
    titre: 'Notification temps réel (simulation Mercure)',
    message:
      'Mise à jour reçue en direct : vérifiez le suivi SLA du ticket TCK-2026-101 (Amphithéâtre principal).',
    lue: false,
    dateEnvoi: new Date().toISOString(),
    lien: '/tickets/101',
    rolesCibles: role ? [role, ROLES.ADMINISTRATEUR, ROLES.ORGANISATEUR] : Object.values(ROLES),
  }
  prochainIdNotif += 1
  notificationsMemoire = [nouvelle, ...notificationsMemoire]
  return { ...nouvelle }
}
