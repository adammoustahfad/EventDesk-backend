import {
  DELAIS_SLA_EN_HEURES,
  LIBELLES_PRIORITES,
  LIBELLES_STATUTS,
  PRIORITES,
  ROLES,
  STATUTS_TICKET,
} from '../../utils/constantes'
import {
  creerErreurAccesRefuse,
  estEntreeHistoriqueInterne,
  peutAffecterTicket,
  peutConsulterTicket,
  peutVoirNotesInternes,
} from '../../utils/permissions'
import { estTransitionAutorisee } from '../../utils/workflow'
import {
  incrementerTicketsEvenementDemo,
  trouverEvenementDemo,
} from './evenementsDemo'

/**
 * Données FICTIVES de tickets, commentaires et historiques réservées au
 * MODE DÉMONSTRATION (VITE_USE_MOCK_API=true).
 *
 * Les dates de création et d'échéance sont calculées dynamiquement pour illustrer
 * les tickets dans les délais, proches de l'échéance et en retard SLA.
 */

// Liste fictive des techniciens disponibles pour l'affectation des tickets.
export const TECHNICIENS_DEMO = [
  { id: 2, nom: 'Yassine Idrissi', specialite: 'Audiovisuel & Réseaux' },
  { id: 12, nom: 'Nadia Benali', specialite: 'Logistique & Accès' },
  { id: 13, nom: 'Omar Tazi', specialite: 'Sonorisation & Scène' },
  { id: 14, nom: 'Hajar Mansouri', specialite: 'Infrastructure & Énergie' },
]

// Calcule une date ISO décalée de N minutes par rapport à maintenant.
function ilYaMinutes(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString()
}

// Calcule une échéance SLA à partir de la date de création et de la priorité.
function calculerEcheanceDemo(dateCreationIso, priorite) {
  const heures = DELAIS_SLA_EN_HEURES[priorite] ?? 24
  return new Date(new Date(dateCreationIso).getTime() + heures * 3600 * 1000).toISOString()
}

function construireTicket(modele) {
  const dateCreation = ilYaMinutes(modele.creeIlYaMinutes)
  const echeance = calculerEcheanceDemo(dateCreation, modele.priorite)
  const dateResolution = modele.resoluIlYaMinutes ? ilYaMinutes(modele.resoluIlYaMinutes) : null

  return {
    id: modele.id,
    reference: modele.reference,
    titre: modele.titre,
    description: modele.description,
    priorite: modele.priorite,
    statut: modele.statut,
    dateCreation,
    echeance,
    dateResolution,
    evenementId: modele.evenementId,
    evenementTitre: modele.evenementTitre,
    demandeurId: modele.demandeurId,
    demandeurNom: modele.demandeurNom,
    technicienId: modele.technicienId ?? null,
    technicienNom: modele.technicienNom ?? null,
    archive: Boolean(modele.archive),
  }
}

const TICKETS_INITIAUX = [
  construireTicket({
    id: 101,
    reference: 'TCK-2026-101',
    titre: 'Panne vidéoprojecteur — Amphithéâtre principal',
    description:
      "Le vidéoprojecteur principal n'affiche plus aucun signal HDMI depuis le début de la plénière. Un poste de secours a été branché sans succès.",
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.EN_COURS,
    creeIlYaMinutes: 85,
    evenementId: 1,
    evenementTitre: 'Forum Ingénierie 3IIR',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
    technicienId: 2,
    technicienNom: 'Yassine Idrissi',
  }),
  construireTicket({
    id: 102,
    reference: 'TCK-2026-102',
    titre: 'Micro sans fil non détecté sur scène B',
    description:
      'Le récepteur HF du pupitre principal ne détecte plus le micro cravate de l’intervenant. Interférences audibles sur le canal 4.',
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.AFFECTE,
    creeIlYaMinutes: 150,
    evenementId: 2,
    evenementTitre: 'Conférence Cybersécurité & Réseaux',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
    technicienId: 13,
    technicienNom: 'Omar Tazi',
  }),
  construireTicket({
    id: 103,
    reference: 'TCK-2026-103',
    titre: 'Débit Wi-Fi insuffisant dans la salle ateliers',
    description:
      'Les équipes du hackathon subissent des coupures régulières lors des push Git et du téléchargement des images Docker.',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.EN_COURS,
    creeIlYaMinutes: 290,
    evenementId: 3,
    evenementTitre: 'Hackathon Printemps EventDesk',
    demandeurId: 21,
    demandeurNom: 'Lina Chraibi',
    technicienId: 2,
    technicienNom: 'Yassine Idrissi',
  }),
  construireTicket({
    id: 104,
    reference: 'TCK-2026-104',
    titre: 'Badge visiteur non reconnu à l’accueil',
    description:
      'La borne de scan QR de l’entrée Nord rejette les badges imprimés après 9 h 30. File d’attente en cours de formation.',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.NOUVEAU,
    creeIlYaMinutes: 95,
    evenementId: 1,
    evenementTitre: 'Forum Ingénierie 3IIR',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
  }),
  construireTicket({
    id: 105,
    reference: 'TCK-2026-105',
    titre: 'Besoin d’une multiprise supplémentaire — Stand 14',
    description:
      'Le stand entreprise numéro 14 ne dispose que d’une prise murale pour deux écrans de démonstration et trois ordinateurs portables.',
    priorite: PRIORITES.MOYENNE,
    statut: STATUTS_TICKET.OUVERT,
    creeIlYaMinutes: 360,
    evenementId: 4,
    evenementTitre: 'Salon Recrutement IT & Stages',
    demandeurId: 22,
    demandeurNom: 'Mehdi Rami',
  }),
  construireTicket({
    id: 106,
    reference: 'TCK-2026-106',
    titre: 'Écran d’affichage programme figé dans le hall',
    description:
      'L’écran dynamique indiquant les horaires des conférences reste bloqué sur le créneau du matin malgré un redémarrage électrique.',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.EN_COURS,
    creeIlYaMinutes: 560,
    evenementId: 2,
    evenementTitre: 'Conférence Cybersécurité & Réseaux',
    demandeurId: 23,
    demandeurNom: 'Sami Berrada',
    technicienId: 13,
    technicienNom: 'Omar Tazi',
  }),
  construireTicket({
    id: 107,
    reference: 'TCK-2026-107',
    titre: 'Remplacement câble HDMI salle de conférence 2',
    description:
      'Le câble HDMI d’origine présente un faux contact dès qu’on déplace le portable. Remplacé par un câble blindé 3 m.',
    priorite: PRIORITES.MOYENNE,
    statut: STATUTS_TICKET.RESOLU,
    creeIlYaMinutes: 720,
    resoluIlYaMinutes: 180,
    evenementId: 3,
    evenementTitre: 'Hackathon Printemps EventDesk',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
    technicienId: 2,
    technicienNom: 'Yassine Idrissi',
  }),
  construireTicket({
    id: 108,
    reference: 'TCK-2026-108',
    titre: 'Signalétique directionnelle manquante au 2e étage',
    description:
      'Les panneaux indiquant l’accès aux salles d’entretiens rapides ont été posés au sortir de l’ascenseur B.',
    priorite: PRIORITES.BASSE,
    statut: STATUTS_TICKET.CLOTURE,
    creeIlYaMinutes: 2600,
    resoluIlYaMinutes: 900,
    evenementId: 1,
    evenementTitre: 'Forum Ingénierie 3IIR',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
    technicienId: 12,
    technicienNom: 'Nadia Benali',
  }),
  construireTicket({
    id: 109,
    reference: 'TCK-2026-109',
    titre: 'Climatisation trop forte en salle jury 3',
    description:
      'Température réglée à 21 °C après intervention sur le thermostat central de l’aile Est.',
    priorite: PRIORITES.BASSE,
    statut: STATUTS_TICKET.RESOLU,
    creeIlYaMinutes: 1400,
    resoluIlYaMinutes: 120,
    evenementId: 4,
    evenementTitre: 'Salon Recrutement IT & Stages',
    demandeurId: 1,
    demandeurNom: 'Karim Alaoui',
    technicienId: 14,
    technicienNom: 'Hajar Mansouri',
  }),
  construireTicket({
    id: 110,
    reference: 'TCK-2026-110',
    titre: 'Sonorisation saturée lors de la table ronde',
    description:
      'Effet larsen récurrent sur les enceintes gauche lorsque deux intervenants parlent simultanément.',
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.AFFECTE,
    creeIlYaMinutes: 45,
    evenementId: 2,
    evenementTitre: 'Conférence Cybersécurité & Réseaux',
    demandeurId: 24,
    demandeurNom: 'Ines Fassi',
    technicienId: 2,
    technicienNom: 'Yassine Idrissi',
  }),
  construireTicket({
    id: 111,
    reference: 'TCK-2026-111',
    titre: 'Accès SSH bloqué sur le réseau ateliers DevOps',
    description:
      'Le port 22 sortant semble filtré sur le VLAN de la salle C204 pour les dépôts Git.',
    priorite: PRIORITES.MOYENNE,
    statut: STATUTS_TICKET.NOUVEAU,
    creeIlYaMinutes: 190,
    evenementId: 5,
    evenementTitre: 'Atelier Cloud & DevOps Symfony',
    demandeurId: 25,
    demandeurNom: 'Youssef Amrani',
  }),
  construireTicket({
    id: 112,
    reference: 'TCK-2026-112',
    titre: 'Vérification éclairage scène principale (archive)',
    description:
      'Contrôle complet des projecteurs LED effectué avant la cérémonie de remise des diplômes.',
    priorite: PRIORITES.BASSE,
    statut: STATUTS_TICKET.CLOTURE,
    creeIlYaMinutes: 9000,
    resoluIlYaMinutes: 7500,
    evenementId: 8,
    evenementTitre: 'Remise des Diplômes — Promotion précédente',
    demandeurId: 3,
    demandeurNom: 'Salma Bennani',
    technicienId: 13,
    technicienNom: 'Omar Tazi',
    archive: true,
  }),
]

// Commentaires initiaux fictifs (publics + notes internes réservées à l'équipe).
const COMMENTAIRES_INITIAUX = {
  101: [
    {
      id: 1,
      ticketId: 101,
      auteurId: 1,
      auteurNom: 'Karim Alaoui',
      auteurRole: ROLES.CLIENT,
      contenu: 'Merci de votre réactivité, la conférence plénière reprend dans 30 minutes.',
      estInterne: false,
      date: ilYaMinutes(75),
    },
    {
      id: 2,
      ticketId: 101,
      auteurId: 3,
      auteurNom: 'Salma Bennani',
      auteurRole: ROLES.ORGANISATEUR,
      contenu: 'Note interne : un vidéoprojecteur de rechange est stocké en régie B (clé n°4).',
      estInterne: true,
      date: ilYaMinutes(68),
    },
    {
      id: 3,
      ticketId: 101,
      auteurId: 2,
      auteurNom: 'Yassine Idrissi',
      auteurRole: ROLES.TECHNICIEN,
      contenu:
        'Je suis sur place en régie : le boîtier répartiteur HDMI semble défectueux, je procède au contournement.',
      estInterne: false,
      date: ilYaMinutes(42),
    },
    {
      id: 4,
      ticketId: 101,
      auteurId: 2,
      auteurNom: 'Yassine Idrissi',
      auteurRole: ROLES.TECHNICIEN,
      contenu: 'Note interne : prévoir le remplacement définitif du splitter Kramer après l’événement.',
      estInterne: true,
      date: ilYaMinutes(35),
    },
  ],
  107: [
    {
      id: 5,
      ticketId: 107,
      auteurId: 2,
      auteurNom: 'Yassine Idrissi',
      auteurRole: ROLES.TECHNICIEN,
      contenu: 'Le câble HDMI a été remplacé et testé avec deux postes. Pouvez-vous valider la clôture ?',
      estInterne: false,
      date: ilYaMinutes(180),
    },
  ],
  108: [
    {
      id: 6,
      ticketId: 108,
      auteurId: 12,
      auteurNom: 'Nadia Benali',
      auteurRole: ROLES.TECHNICIEN,
      contenu: 'Signalétique installée sur les 3 paliers de l’étage 2.',
      estInterne: false,
      date: ilYaMinutes(950),
    },
    {
      id: 7,
      ticketId: 108,
      auteurId: 1,
      auteurNom: 'Karim Alaoui',
      auteurRole: ROLES.CLIENT,
      contenu: 'Parfait, tout est bien visible maintenant. Je valide la clôture.',
      estInterne: false,
      date: ilYaMinutes(900),
    },
  ],
}

// Historique initial fictif de chaque ticket.
function construireHistoriqueInitial() {
  const dico = {}

  TICKETS_INITIAUX.forEach((ticket) => {
    const entrees = [
      {
        id: ticket.id * 100 + 1,
        ticketId: ticket.id,
        action: 'Création du ticket',
        details: `Priorité initiale : ${LIBELLES_PRIORITES[ticket.priorite]}`,
        ancienneValeur: null,
        nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.NOUVEAU],
        auteurNom: ticket.demandeurNom,
        auteurRole: ROLES.CLIENT,
        date: ticket.dateCreation,
      },
    ]

    if (ticket.technicienNom) {
      entrees.unshift({
        id: ticket.id * 100 + 2,
        ticketId: ticket.id,
        action: 'Affectation à un technicien',
        details: `Ticket affecté à ${ticket.technicienNom}.`,
        ancienneValeur: LIBELLES_STATUTS[STATUTS_TICKET.OUVERT],
        nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.AFFECTE],
        auteurNom: 'Salma Bennani',
        auteurRole: ROLES.ORGANISATEUR,
        date: ilYaMinutes(Math.max(5, Math.round((Date.now() - new Date(ticket.dateCreation).getTime()) / 60000) - 10)),
      })
    }

    if (
      ticket.statut === STATUTS_TICKET.EN_COURS ||
      ticket.statut === STATUTS_TICKET.RESOLU ||
      ticket.statut === STATUTS_TICKET.CLOTURE
    ) {
      entrees.unshift({
        id: ticket.id * 100 + 3,
        ticketId: ticket.id,
        action: 'Changement de statut',
        details: 'Intervention technique démarrée.',
        ancienneValeur: LIBELLES_STATUTS[STATUTS_TICKET.AFFECTE],
        nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.EN_COURS],
        auteurNom: ticket.technicienNom || 'Yassine Idrissi',
        auteurRole: ROLES.TECHNICIEN,
        date: ilYaMinutes(Math.max(3, Math.round((Date.now() - new Date(ticket.dateCreation).getTime()) / 60000) - 25)),
      })
    }

    if (ticket.statut === STATUTS_TICKET.RESOLU || ticket.statut === STATUTS_TICKET.CLOTURE) {
      entrees.unshift({
        id: ticket.id * 100 + 4,
        ticketId: ticket.id,
        action: 'Changement de statut',
        details: 'Incident marqué comme résolu.',
        ancienneValeur: LIBELLES_STATUTS[STATUTS_TICKET.EN_COURS],
        nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.RESOLU],
        auteurNom: ticket.technicienNom || 'Yassine Idrissi',
        auteurRole: ROLES.TECHNICIEN,
        date: ticket.dateResolution || ilYaMinutes(150),
      })
    }

    if (ticket.statut === STATUTS_TICKET.CLOTURE) {
      entrees.unshift({
        id: ticket.id * 100 + 5,
        ticketId: ticket.id,
        action: 'Clôture validée',
        details: 'Le ticket est désormais clôturé et verrouillé.',
        ancienneValeur: LIBELLES_STATUTS[STATUTS_TICKET.RESOLU],
        nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.CLOTURE],
        auteurNom: ticket.demandeurNom,
        auteurRole: ROLES.CLIENT,
        date: ticket.dateResolution || ilYaMinutes(100),
      })
    }

    dico[ticket.id] = entrees
  })

  return dico
}

let ticketsMemoire = TICKETS_INITIAUX.map((t) => ({ ...t }))
let commentairesMemoire = Object.fromEntries(
  Object.entries(COMMENTAIRES_INITIAUX).map(([cle, liste]) => [cle, liste.map((c) => ({ ...c }))]),
)
let historiqueMemoire = construireHistoriqueInitial()
let prochainNumero = 113
let prochainIdCommentaire = 200
let prochainIdHistorique = 50000

function enregistrerEntreeHistorique(ticketId, entree) {
  const nouvelleEntree = {
    id: prochainIdHistorique,
    ticketId: Number(ticketId),
    date: new Date().toISOString(),
    ...entree,
  }
  prochainIdHistorique += 1

  const existant = historiqueMemoire[ticketId] ?? []
  historiqueMemoire[ticketId] = [nouvelleEntree, ...existant]
  return nouvelleEntree
}

export function listerTicketsDemo() {
  return ticketsMemoire.map((t) => ({ ...t }))
}

export function trouverTicketDemo(id) {
  const ticket = ticketsMemoire.find((t) => t.id === Number(id))
  return ticket ? { ...ticket } : null
}

export function creerTicketDemo(donnees, utilisateur) {
  const evenement = trouverEvenementDemo(donnees.evenementId)
  if (!evenement || evenement.archive) {
    throw new Error('Un ticket doit obligatoirement être lié à un événement actif.')
  }

  const maintenantIso = new Date().toISOString()
  const nouveauTicket = {
    id: prochainNumero,
    reference: `TCK-2026-${prochainNumero}`,
    titre: donnees.titre.trim(),
    description: donnees.description.trim(),
    priorite: donnees.priorite,
    statut: STATUTS_TICKET.NOUVEAU,
    dateCreation: maintenantIso,
    echeance: calculerEcheanceDemo(maintenantIso, donnees.priorite),
    dateResolution: null,
    evenementId: evenement.id,
    evenementTitre: evenement.titre,
    demandeurId: utilisateur?.id ?? 1,
    demandeurNom: utilisateur?.nom ?? 'Karim Alaoui',
    technicienId: null,
    technicienNom: null,
    archive: false,
  }

  prochainNumero += 1
  ticketsMemoire = [nouveauTicket, ...ticketsMemoire]
  incrementerTicketsEvenementDemo(evenement.id)

  enregistrerEntreeHistorique(nouveauTicket.id, {
    action: 'Création du ticket',
    details: `Lié à l'événement « ${evenement.titre} » (priorité ${LIBELLES_PRIORITES[nouveauTicket.priorite]}).`,
    ancienneValeur: null,
    nouvelleValeur: LIBELLES_STATUTS[STATUTS_TICKET.NOUVEAU],
    auteurNom: utilisateur?.nom ?? 'Utilisateur',
    auteurRole: utilisateur?.role ?? ROLES.CLIENT,
  })

  return { ...nouveauTicket }
}

export function modifierTicketDemo(id, donnees, utilisateur) {
  const identifiant = Number(id)
  let modifie = null

  ticketsMemoire = ticketsMemoire.map((ticket) => {
    if (ticket.id !== identifiant) return ticket
    if (ticket.statut === STATUTS_TICKET.CLOTURE) {
      throw new Error('Un ticket clôturé est verrouillé et ne peut pas être modifié.')
    }

    const evenement = donnees.evenementId ? trouverEvenementDemo(donnees.evenementId) : null
    const nouvellePriorite = donnees.priorite ?? ticket.priorite
    const prioriteModifiee = nouvellePriorite !== ticket.priorite
    const nouvelleEcheance = prioriteModifiee
      ? calculerEcheanceDemo(ticket.dateCreation, nouvellePriorite)
      : ticket.echeance

    modifie = {
      ...ticket,
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      priorite: nouvellePriorite,
      echeance: nouvelleEcheance,
      evenementId: evenement ? evenement.id : ticket.evenementId,
      evenementTitre: evenement ? evenement.titre : ticket.evenementTitre,
    }

    enregistrerEntreeHistorique(ticket.id, {
      action: prioriteModifiee ? 'Modification et repriorisation' : 'Modification du ticket',
      details: prioriteModifiee
        ? `Priorité modifiée (${LIBELLES_PRIORITES[ticket.priorite]} → ${LIBELLES_PRIORITES[nouvellePriorite]}), échéance SLA recalculée.`
        : 'Informations générales du ticket mises à jour.',
      ancienneValeur: prioriteModifiee ? LIBELLES_PRIORITES[ticket.priorite] : null,
      nouvelleValeur: prioriteModifiee ? LIBELLES_PRIORITES[nouvellePriorite] : null,
      auteurNom: utilisateur?.nom ?? 'Utilisateur',
      auteurRole: utilisateur?.role ?? ROLES.ORGANISATEUR,
    })

    return modifie
  })

  return modifie ? { ...modifie } : null
}

/**
 * Affecte un technicien au ticket et passe son statut à "Affecté" si nécessaire.
 */
export function affecterTicketDemo(id, technicienId, utilisateur) {
  if (utilisateur && !peutAffecterTicket(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent affecter un ticket.",
    )
  }

  const technicien = TECHNICIENS_DEMO.find((t) => t.id === Number(technicienId))
  if (!technicien) {
    throw new Error('Le technicien sélectionné est introuvable.')
  }

  let misAJour = null
  ticketsMemoire = ticketsMemoire.map((ticket) => {
    if (ticket.id !== Number(id)) return ticket
    const ancienStatut = ticket.statut
    const nouveauStatut =
      ticket.statut === STATUTS_TICKET.NOUVEAU || ticket.statut === STATUTS_TICKET.OUVERT
        ? STATUTS_TICKET.AFFECTE
        : ticket.statut

    misAJour = {
      ...ticket,
      technicienId: technicien.id,
      technicienNom: technicien.nom,
      statut: nouveauStatut,
    }

    enregistrerEntreeHistorique(ticket.id, {
      action: ticket.technicienNom ? 'Réaffectation du technicien' : 'Affectation à un technicien',
      details: `Technicien désigné : ${technicien.nom}.`,
      ancienneValeur: ancienStatut !== nouveauStatut ? LIBELLES_STATUTS[ancienStatut] : ticket.technicienNom,
      nouvelleValeur: ancienStatut !== nouveauStatut ? LIBELLES_STATUTS[nouveauStatut] : technicien.nom,
      auteurNom: utilisateur?.nom ?? 'Organisateur',
      auteurRole: utilisateur?.role ?? ROLES.ORGANISATEUR,
    })

    return misAJour
  })

  return misAJour ? { ...misAJour } : null
}

/**
 * Applique une transition du workflow en vérifiant les règles du cahier des charges.
 */
export function changerStatutTicketDemo(id, nouveauStatut, utilisateur, motif = '') {
  const ticketActuel = trouverTicketDemo(id)
  if (!ticketActuel) {
    throw new Error('Ticket introuvable.')
  }
  if (!estTransitionAutorisee(ticketActuel, nouveauStatut, utilisateur)) {
    throw new Error('Cette transition de statut n’est pas autorisée pour votre rôle ou ce statut.')
  }

  let misAJour = null
  ticketsMemoire = ticketsMemoire.map((ticket) => {
    if (ticket.id !== Number(id)) return ticket
    const ancienStatut = ticket.statut

    misAJour = {
      ...ticket,
      statut: nouveauStatut,
      dateResolution:
        nouveauStatut === STATUTS_TICKET.RESOLU
          ? new Date().toISOString()
          : nouveauStatut === STATUTS_TICKET.OUVERT
            ? null
            : ticket.dateResolution,
    }

    const estReouverture =
      ancienStatut === STATUTS_TICKET.CLOTURE && nouveauStatut === STATUTS_TICKET.OUVERT
    const action = estReouverture
      ? 'Réouverture du ticket'
      : nouveauStatut === STATUTS_TICKET.CLOTURE
        ? 'Clôture validée'
        : 'Changement de statut'

    const detailsBase = estReouverture
      ? 'Ticket déverrouillé par l’organisateur.'
      : `Passage de « ${LIBELLES_STATUTS[ancienStatut]} » à « ${LIBELLES_STATUTS[nouveauStatut]} ».`

    enregistrerEntreeHistorique(ticket.id, {
      action,
      details: motif.trim() ? `${detailsBase} Motif : ${motif.trim()}` : detailsBase,
      ancienneValeur: LIBELLES_STATUTS[ancienStatut],
      nouvelleValeur: LIBELLES_STATUTS[nouveauStatut],
      auteurNom: utilisateur?.nom ?? 'Utilisateur',
      auteurRole: utilisateur?.role ?? ROLES.ORGANISATEUR,
    })

    return misAJour
  })

  return misAJour ? { ...misAJour } : null
}

/**
 * Règle métier : pas de suppression définitive, le ticket est archivé.
 */
export function archiverTicketDemo(id, utilisateur) {
  if (utilisateur && !peutAffecterTicket(utilisateur)) {
    throw creerErreurAccesRefuse(
      "Seuls l'Organisateur et l'Administrateur peuvent archiver un ticket.",
    )
  }

  let archive = null
  ticketsMemoire = ticketsMemoire.map((ticket) => {
    if (ticket.id !== Number(id)) return ticket
    archive = { ...ticket, archive: true }

    enregistrerEntreeHistorique(ticket.id, {
      action: 'Archivage du ticket',
      details: 'Ticket archivé (conservé en lecture seule sans suppression définitive).',
      ancienneValeur: 'Actif',
      nouvelleValeur: 'Archivé',
      auteurNom: utilisateur?.nom ?? 'Organisateur',
      auteurRole: utilisateur?.role ?? ROLES.ORGANISATEUR,
    })

    return archive
  })
  return archive ? { ...archive } : null
}

/**
 * Retourne les commentaires d'un ticket.
 * RÈGLE DE CONFIDENTIALITÉ (§3.3) :
 * - Un utilisateur non autorisé à consulter ce ticket ne peut pas lire ses commentaires.
 * - Les notes internes ne sont JAMAIS renvoyées au Client.
 */
export function recupererCommentairesDemo(ticketId, utilisateur) {
  const ticket = trouverTicketDemo(ticketId)
  if (utilisateur && ticket && !peutConsulterTicket(utilisateur, ticket)) {
    throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de consulter ce ticket.")
  }

  const liste = commentairesMemoire[Number(ticketId)] ?? []
  const peutLireInternes = utilisateur ? peutVoirNotesInternes(utilisateur) : true

  return liste
    .filter((commentaire) => peutLireInternes || !commentaire.estInterne)
    .map((commentaire) => ({ ...commentaire }))
}

/**
 * Ajoute un commentaire public ou une note interne sur un ticket.
 */
export function ajouterCommentaireDemo(ticketId, contenu, estInterne, utilisateur) {
  const ticket = trouverTicketDemo(ticketId)
  if (!ticket) throw new Error('Ticket introuvable.')
  if (utilisateur && !peutConsulterTicket(utilisateur, ticket)) {
    throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de commenter ce ticket.")
  }
  if (ticket.archive) throw new Error('Impossible de commenter un ticket archivé.')
  if (ticket.statut === STATUTS_TICKET.CLOTURE) {
    throw new Error('Ce ticket est clôturé et verrouillé : impossible d’ajouter un commentaire.')
  }

  // Un Client ne peut jamais créer de note interne.
  const interneAutorise =
    utilisateur && !peutVoirNotesInternes(utilisateur) ? false : Boolean(estInterne)

  const nouveauCommentaire = {
    id: prochainIdCommentaire,
    ticketId: Number(ticketId),
    auteurId: utilisateur?.id ?? 1,
    auteurNom: utilisateur?.nom ?? 'Utilisateur',
    auteurRole: utilisateur?.role ?? ROLES.CLIENT,
    contenu: contenu.trim(),
    estInterne: interneAutorise,
    date: new Date().toISOString(),
  }
  prochainIdCommentaire += 1

  const existants = commentairesMemoire[Number(ticketId)] ?? []
  commentairesMemoire[Number(ticketId)] = [...existants, nouveauCommentaire]

  enregistrerEntreeHistorique(ticket.id, {
    action: interneAutorise ? 'Note interne ajoutée' : 'Commentaire public ajouté',
    details: interneAutorise
      ? 'Nouvelle note interne enregistrée pour l’équipe.'
      : 'Nouveau message public publié sur le ticket.',
    ancienneValeur: null,
    nouvelleValeur: null,
    auteurNom: nouveauCommentaire.auteurNom,
    auteurRole: nouveauCommentaire.auteurRole,
    estInterne: interneAutorise,
  })

  return { ...nouveauCommentaire }
}

/**
 * Retourne l'historique d'un ticket du plus récent au plus ancien.
 * Masque strictement toute entrée liée à une note interne pour le rôle Client.
 */
export function recupererHistoriqueDemo(ticketId, utilisateur) {
  const ticket = trouverTicketDemo(ticketId)
  if (utilisateur && ticket && !peutConsulterTicket(utilisateur, ticket)) {
    throw creerErreurAccesRefuse("Vous n'avez pas l'autorisation de consulter ce ticket.")
  }

  const liste = historiqueMemoire[Number(ticketId)] ?? []
  const peutLireInternes = utilisateur ? peutVoirNotesInternes(utilisateur) : true

  return liste
    .filter((entree) => peutLireInternes || !estEntreeHistoriqueInterne(entree))
    .map((entree) => ({ ...entree }))
}
