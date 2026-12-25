import { PRIORITES, STATUTS_TICKET } from '../../utils/constantes'

/**
 * Données FICTIVES d'événements réservées au MODE DÉMONSTRATION (VITE_USE_MOCK_API=true).
 *
 * Les dates sont calculées dynamiquement par rapport à la date actuelle afin que
 * les filtres « En cours », « À venir » et « Terminés » soient toujours pertinents.
 *
 * Les modifications effectuées en mode démonstration (création, édition, archivage)
 * sont conservées en mémoire pendant la session en cours.
 */

// Calcule une date ISO décalée de N jours et H heures par rapport à maintenant.
function dateRelative(decalageJours, heure = 9, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() + decalageJours)
  date.setHours(heure, minute, 0, 0)
  return date.toISOString()
}

// Calcule une date ISO décalée d'un nombre précis d'heures par rapport à l'instant courant.
function dateRelativeHeures(decalageHeures) {
  return new Date(Date.now() + decalageHeures * 3600 * 1000).toISOString()
}

// Jeu initial de 9 événements fictifs (actifs en cours, à venir, terminés et archivés).
const EVENEMENTS_INITIAUX = [
  {
    id: 1,
    titre: 'Forum Ingénierie 3IIR',
    description:
      'Rencontre annuelle entre étudiants en ingénierie informatique, entreprises partenaires et anciens diplômés : conférences plénières, stands de recrutement et ateliers techniques.',
    dateDebut: dateRelative(-1, 8, 30),
    dateFin: dateRelative(2, 18, 0),
    lieu: 'Campus Principal — Amphithéâtre A & Hall Nord',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: false,
    nombreTickets: 14,
    ticketsOuverts: 5,
  },
  {
    id: 2,
    titre: 'Conférence Cybersécurité & Réseaux',
    description:
      'Journée dédiée à la sécurité des infrastructures cloud, aux tests d’intrusion et à la conformité. Démonstrations en direct et table ronde avec des experts RSSI.',
    // Plage relative à l'instant courant pour rester systématiquement « En cours » quelle que soit l'heure.
    dateDebut: dateRelativeHeures(-2),
    dateFin: dateRelativeHeures(6),
    lieu: 'Centre de Conférences — Auditorium B',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: false,
    nombreTickets: 9,
    ticketsOuverts: 3,
  },
  {
    id: 3,
    titre: 'Hackathon Printemps EventDesk',
    description:
      'Compétition de développement de 48 heures en équipes sur le thème des villes intelligentes et de l’accessibilité numérique. Support technique continu sur site.',
    dateDebut: dateRelative(4, 10, 0),
    dateFin: dateRelative(6, 17, 0),
    lieu: 'Bâtiment Innovation — Salles Lab 1 à 6',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: false,
    nombreTickets: 4,
    ticketsOuverts: 2,
  },
  {
    id: 4,
    titre: 'Salon Recrutement IT & Stages',
    description:
      'Plus de 35 entreprises technologiques présentes pour des entretiens express, simulations techniques et présentation des offres de PFE.',
    dateDebut: dateRelative(10, 9, 0),
    dateFin: dateRelative(11, 17, 30),
    lieu: 'Grand Hall d’Exposition — Stands 1 à 40',
    organisateurId: 4,
    organisateurNom: 'Admin EventDesk',
    archive: false,
    nombreTickets: 6,
    ticketsOuverts: 1,
  },
  {
    id: 5,
    titre: 'Atelier Cloud & DevOps Symfony',
    description:
      'Sessions pratiques consacrées à Docker, l’intégration continue, la supervision d’API REST et la mise en production sécurisée.',
    dateDebut: dateRelative(16, 14, 0),
    dateFin: dateRelative(16, 18, 0),
    lieu: 'Salle Informatique C204',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: false,
    nombreTickets: 2,
    ticketsOuverts: 1,
  },
  {
    id: 6,
    titre: 'Journée Portes Ouvertes Campus',
    description:
      'Accueil des futurs étudiants et de leurs familles, visites guidées des laboratoires, démonstrations robotiques et stands d’orientation.',
    dateDebut: dateRelative(24, 9, 30),
    dateFin: dateRelative(24, 17, 0),
    lieu: 'Ensemble du Campus — Accueil Central',
    organisateurId: 4,
    organisateurNom: 'Admin EventDesk',
    archive: false,
    nombreTickets: 1,
    ticketsOuverts: 0,
  },
  {
    id: 7,
    titre: 'Séminaire Intelligence Artificielle Appliquée',
    description:
      'Retours d’expérience sur les systèmes de recommandation, le traitement du langage naturel et l’éthique des données en entreprise.',
    dateDebut: dateRelative(-8, 9, 0),
    dateFin: dateRelative(-7, 17, 0),
    lieu: 'Amphithéâtre B — Bâtiment Sciences',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: false,
    nombreTickets: 11,
    ticketsOuverts: 0,
  },
  {
    id: 8,
    titre: 'Remise des Diplômes — Promotion précédente',
    description:
      'Cérémonie officielle, diffusion vidéo en direct, captation photo et réception des diplômés et partenaires institutionnels.',
    dateDebut: dateRelative(-40, 15, 0),
    dateFin: dateRelative(-40, 21, 0),
    lieu: 'Grand Auditorium — Scène Principale',
    organisateurId: 3,
    organisateurNom: 'Salma Bennani',
    archive: true,
    nombreTickets: 18,
    ticketsOuverts: 0,
  },
  {
    id: 9,
    titre: 'Colloque Systèmes Embarqués (Archivé)',
    description:
      'Édition archivée du colloque consacré à l’IoT industriel et aux réseaux bas débit. Conservé uniquement pour la traçabilité des interventions.',
    dateDebut: dateRelative(-75, 8, 30),
    dateFin: dateRelative(-74, 17, 30),
    lieu: 'Pôle Recherche — Salle Conférence R1',
    organisateurId: 4,
    organisateurNom: 'Admin EventDesk',
    archive: true,
    nombreTickets: 12,
    ticketsOuverts: 0,
  },
]

// Aperçu fictif de quelques tickets rattachés aux événements (pour la page de détail).
const TICKETS_PAR_EVENEMENT_DEMO = {
  1: [
    {
      id: 101,
      reference: 'TCK-2026-101',
      titre: 'Panne vidéoprojecteur — Amphithéâtre principal',
      priorite: PRIORITES.CRITIQUE,
      statut: STATUTS_TICKET.EN_COURS,
      technicien: 'Yassine Idrissi',
    },
    {
      id: 104,
      reference: 'TCK-2026-104',
      titre: 'Badge visiteur non reconnu à l’accueil',
      priorite: PRIORITES.HAUTE,
      statut: STATUTS_TICKET.NOUVEAU,
      technicien: null,
    },
    {
      id: 108,
      reference: 'TCK-2026-108',
      titre: 'Signalétique directionnelle manquante au 2e étage',
      priorite: PRIORITES.BASSE,
      statut: STATUTS_TICKET.CLOTURE,
      technicien: 'Nadia Benali',
    },
  ],
  2: [
    {
      id: 102,
      reference: 'TCK-2026-102',
      titre: 'Micro sans fil non détecté sur scène B',
      priorite: PRIORITES.CRITIQUE,
      statut: STATUTS_TICKET.AFFECTE,
      technicien: 'Omar Tazi',
    },
    {
      id: 106,
      reference: 'TCK-2026-106',
      titre: 'Écran d’affichage programme figé dans le hall',
      priorite: PRIORITES.HAUTE,
      statut: STATUTS_TICKET.EN_COURS,
      technicien: 'Omar Tazi',
    },
  ],
  3: [
    {
      id: 103,
      reference: 'TCK-2026-103',
      titre: 'Débit Wi-Fi insuffisant dans la salle ateliers',
      priorite: PRIORITES.HAUTE,
      statut: STATUTS_TICKET.EN_COURS,
      technicien: 'Yassine Idrissi',
    },
  ],
}

// Copie modifiable en mémoire pour que la création/édition/archivage fonctionne en mode démo.
let evenementsMemoire = EVENEMENTS_INITIAUX.map((item) => ({ ...item }))
let prochainIdentifiant = 10

export function listerEvenementsDemo() {
  return evenementsMemoire.map((item) => ({ ...item }))
}

export function trouverEvenementDemo(id) {
  const identifiant = Number(id)
  const evenement = evenementsMemoire.find((item) => item.id === identifiant)
  if (!evenement) return null

  return {
    ...evenement,
    ticketsAssocies: TICKETS_PAR_EVENEMENT_DEMO[identifiant] ?? [],
  }
}

export function creerEvenementDemo(donnees, utilisateur) {
  const nouvelEvenement = {
    id: prochainIdentifiant,
    titre: donnees.titre.trim(),
    description: donnees.description.trim(),
    dateDebut: new Date(donnees.dateDebut).toISOString(),
    dateFin: new Date(donnees.dateFin).toISOString(),
    lieu: donnees.lieu.trim(),
    organisateurId: utilisateur?.id ?? 3,
    organisateurNom: utilisateur?.nom ?? 'Salma Bennani',
    archive: false,
    nombreTickets: 0,
    ticketsOuverts: 0,
  }
  prochainIdentifiant += 1
  evenementsMemoire = [nouvelEvenement, ...evenementsMemoire]
  return { ...nouvelEvenement }
}

export function modifierEvenementDemo(id, donnees) {
  const identifiant = Number(id)
  let misAJour = null

  evenementsMemoire = evenementsMemoire.map((item) => {
    if (item.id !== identifiant) return item
    misAJour = {
      ...item,
      titre: donnees.titre.trim(),
      description: donnees.description.trim(),
      dateDebut: new Date(donnees.dateDebut).toISOString(),
      dateFin: new Date(donnees.dateFin).toISOString(),
      lieu: donnees.lieu.trim(),
    }
    return misAJour
  })

  return misAJour ? { ...misAJour } : null
}

/**
 * Règle métier EventDesk : pas de suppression définitive, un événement est archivé.
 */
export function archiverEvenementDemo(id) {
  const identifiant = Number(id)
  let archive = null

  evenementsMemoire = evenementsMemoire.map((item) => {
    if (item.id !== identifiant) return item
    archive = { ...item, archive: true }
    return archive
  })

  return archive ? { ...archive } : null
}

/**
 * Incrémente les compteurs de tickets d'un événement lorsqu'un nouveau ticket
 * lui est rattaché en mode démonstration (maintient la cohérence entre pages).
 */
export function incrementerTicketsEvenementDemo(evenementId) {
  const identifiant = Number(evenementId)
  evenementsMemoire = evenementsMemoire.map((item) =>
    item.id === identifiant
      ? {
          ...item,
          nombreTickets: (item.nombreTickets ?? 0) + 1,
          ticketsOuverts: (item.ticketsOuverts ?? 0) + 1,
        }
      : item,
  )
}
