import { lireLangueActive, traduire } from '../../i18n/traduction'
import { PRIORITES, ROLES, STATUTS_TICKET } from '../../utils/constantes'
import { formaterDureeMinutes } from '../../utils/sla'

/**
 * Données FICTIVES du tableau de bord réservées exclusivement au MODE DÉMONSTRATION
 * (VITE_USE_MOCK_API=true).
 *
 * Elles varient de façon cohérente selon :
 *  - le rôle connecté (Client, Technicien, Organisateur, Administrateur) ;
 *  - la période sélectionnée ("7j", "30j", "90j") ;
 *  - l'événement éventuellement filtré (`evenementId` optionnel).
 *
 * Inclut également les valeurs de la période précédente et le MTTR (temps moyen
 * de résolution en minutes) pour alimenter les badges comparatifs.
 */

const COEFFICIENTS_PERIODE = {
  '7j': 1,
  '30j': 3.4,
  '90j': 8.5,
}

// Coefficients de répartition réalistes par événement (cohérents avec evenementsDemo.js).
const PROFILS_EVENEMENTS = {
  1: { facteur: 0.38, mttrFacteur: 0.92, slaBonus: 2 },
  2: { facteur: 0.31, mttrFacteur: 1.08, slaBonus: -2 },
  3: { facteur: 0.24, mttrFacteur: 0.88, slaBonus: 3 },
  4: { facteur: 0.19, mttrFacteur: 1.02, slaBonus: 1 },
}

const EVOLUTION_BASE = {
  '7j': [
    { typeAxe: 'jour', index: 0, crees: 6, resolus: 5 },
    { typeAxe: 'jour', index: 1, crees: 9, resolus: 7 },
    { typeAxe: 'jour', index: 2, crees: 7, resolus: 8 },
    { typeAxe: 'jour', index: 3, crees: 11, resolus: 9 },
    { typeAxe: 'jour', index: 4, crees: 8, resolus: 10 },
    { typeAxe: 'jour', index: 5, crees: 4, resolus: 4 },
    { typeAxe: 'jour', index: 6, crees: 3, resolus: 3 },
  ],
  '30j': [
    { typeAxe: 'semaine', numero: 1, crees: 34, resolus: 30 },
    { typeAxe: 'semaine', numero: 2, crees: 42, resolus: 39 },
    { typeAxe: 'semaine', numero: 3, crees: 38, resolus: 41 },
    { typeAxe: 'semaine', numero: 4, crees: 48, resolus: 44 },
  ],
  '90j': [
    { typeAxe: 'cle', cle: 'dashboard.evolutionAxes.moisMoins2', crees: 118, resolus: 110 },
    { typeAxe: 'cle', cle: 'dashboard.evolutionAxes.moisMoins1', crees: 136, resolus: 129 },
    { typeAxe: 'cle', cle: 'dashboard.evolutionAxes.moisEnCours', crees: 154, resolus: 145 },
  ],
}

// Localise le libellé d'un point d'axe temporel (jours, semaines ou mois) selon la langue active.
function formaterLibelleEvolution(point, langue) {
  if (point.typeAxe === 'jour') {
    const jours = traduire('dashboard.evolutionAxes.jours', langue)
    return Array.isArray(jours) ? (jours[point.index] ?? '') : ''
  }
  if (point.typeAxe === 'semaine') {
    return traduire('dashboard.evolutionAxes.semaine', langue, { numero: point.numero })
  }
  return traduire(point.cle, langue)
}

// Construit le libellé SLA localisé (FR / EN / AR) d'un ticket récent fictif.
function formaterSlaTicketDemo(ticket, langue) {
  if (ticket.slaType === 'retard') {
    return traduire('sla.retardDe', langue, {
      duree: formaterDureeMinutes(ticket.slaMinutes, langue),
    })
  }
  if (ticket.slaType === 'restant') {
    return traduire('sla.restantes', langue, {
      duree: formaterDureeMinutes(ticket.slaMinutes, langue),
    })
  }
  if (ticket.slaType === 'cloture') {
    return traduire('sla.clotureDansDelais', langue)
  }
  return traduire('sla.resoluDansDelais', langue)
}

const CHARGE_TECHNICIENS_BASE = [
  { nom: 'Yassine Idrissi', affectes: 4, enCours: 5, enRetard: 1 },
  { nom: 'Nadia Benali', affectes: 3, enCours: 4, enRetard: 0 },
  { nom: 'Omar Tazi', affectes: 5, enCours: 3, enRetard: 2 },
  { nom: 'Hajar Mansouri', affectes: 2, enCours: 4, enRetard: 0 },
]

// Tickets récents fictifs rattachés aux IDs d'événements de evenementsDemo.js.
const TICKETS_RECENTS_BASE = [
  {
    id: 101,
    reference: 'TCK-2026-101',
    titre: 'Panne vidéoprojecteur — Amphithéâtre principal',
    evenementId: 1,
    evenement: 'Forum Ingénierie 3IIR',
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.EN_COURS,
    technicien: 'Yassine Idrissi',
    demandeur: 'Karim Alaoui',
    slaType: 'restant',
    slaMinutes: 45,
    enRetard: false,
  },
  {
    id: 102,
    reference: 'TCK-2026-102',
    titre: 'Micro sans fil non détecté sur scène B',
    evenementId: 2,
    evenement: 'Conférence Cybersécurité & Réseaux',
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.AFFECTE,
    technicien: 'Omar Tazi',
    demandeur: 'Karim Alaoui',
    slaType: 'retard',
    slaMinutes: 25,
    enRetard: true,
  },
  {
    id: 103,
    reference: 'TCK-2026-103',
    titre: 'Débit Wi-Fi insuffisant dans la salle ateliers',
    evenementId: 3,
    evenement: 'Hackathon Printemps EventDesk',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.EN_COURS,
    technicien: 'Yassine Idrissi',
    demandeur: 'Lina Chraibi',
    slaType: 'restant',
    slaMinutes: 190,
    enRetard: false,
  },
  {
    id: 104,
    reference: 'TCK-2026-104',
    titre: 'Badge visiteur non reconnu à l’accueil',
    evenementId: 1,
    evenement: 'Forum Ingénierie 3IIR',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.NOUVEAU,
    technicien: null,
    demandeur: 'Karim Alaoui',
    slaType: 'restant',
    slaMinutes: 380,
    enRetard: false,
  },
  {
    id: 105,
    reference: 'TCK-2026-105',
    titre: 'Besoin d’une multiprise supplémentaire — Stand 14',
    evenementId: 4,
    evenement: 'Salon Recrutement IT & Stages',
    priorite: PRIORITES.MOYENNE,
    statut: STATUTS_TICKET.OUVERT,
    technicien: null,
    demandeur: 'Mehdi Rami',
    slaType: 'restant',
    slaMinutes: 1080,
    enRetard: false,
  },
  {
    id: 106,
    reference: 'TCK-2026-106',
    titre: 'Écran d’affichage programme figé dans le hall',
    evenementId: 2,
    evenement: 'Conférence Cybersécurité & Réseaux',
    priorite: PRIORITES.HAUTE,
    statut: STATUTS_TICKET.EN_COURS,
    technicien: 'Omar Tazi',
    demandeur: 'Sami Berrada',
    slaType: 'retard',
    slaMinutes: 75,
    enRetard: true,
  },
  {
    id: 107,
    reference: 'TCK-2026-107',
    titre: 'Remplacement câble HDMI salle de conférence 2',
    evenementId: 3,
    evenement: 'Hackathon Printemps EventDesk',
    priorite: PRIORITES.MOYENNE,
    statut: STATUTS_TICKET.RESOLU,
    technicien: 'Yassine Idrissi',
    demandeur: 'Karim Alaoui',
    slaType: 'resolu',
    slaMinutes: 0,
    enRetard: false,
  },
  {
    id: 108,
    reference: 'TCK-2026-108',
    titre: 'Signalétique directionnelle manquante au 2e étage',
    evenementId: 1,
    evenement: 'Forum Ingénierie 3IIR',
    priorite: PRIORITES.BASSE,
    statut: STATUTS_TICKET.CLOTURE,
    technicien: 'Nadia Benali',
    demandeur: 'Karim Alaoui',
    slaType: 'cloture',
    slaMinutes: 0,
    enRetard: false,
  },
  {
    id: 109,
    reference: 'TCK-2026-109',
    titre: 'Climatisation trop forte en salle jury 3',
    evenementId: 4,
    evenement: 'Salon Recrutement IT & Stages',
    priorite: PRIORITES.BASSE,
    statut: STATUTS_TICKET.RESOLU,
    technicien: 'Hajar Mansouri',
    demandeur: 'Karim Alaoui',
    slaType: 'resolu',
    slaMinutes: 0,
    enRetard: false,
  },
  {
    id: 110,
    reference: 'TCK-2026-110',
    titre: 'Sonorisation saturée lors de la table ronde',
    evenementId: 2,
    evenement: 'Conférence Cybersécurité & Réseaux',
    priorite: PRIORITES.CRITIQUE,
    statut: STATUTS_TICKET.AFFECTE,
    technicien: 'Yassine Idrissi',
    demandeur: 'Ines Fassi',
    slaType: 'restant',
    slaMinutes: 65,
    enRetard: false,
  },
]

function echelonner(valeurBase, facteur) {
  return Math.max(0, Math.round(valeurBase * facteur))
}

/**
 * Construit un jeu de statistiques fictif cohérent pour un rôle, une période,
 * éventuellement un événement spécifique, et localisé dans la langue active (FR / EN / AR).
 */
export function genererDonneesDashboardDemo(
  role,
  periode = '30j',
  evenementId = null,
  langue = lireLangueActive(),
) {
  const coeffPeriode = COEFFICIENTS_PERIODE[periode] ?? COEFFICIENTS_PERIODE['30j']
  const idEvenementNum =
    evenementId && evenementId !== 'TOUS' ? Number.parseInt(String(evenementId), 10) : null
  const aFiltreEvenement = Number.isFinite(idEvenementNum) && idEvenementNum > 0

  const profilEvt = aFiltreEvenement
    ? (PROFILS_EVENEMENTS[idEvenementNum] ?? { facteur: 0.22, mttrFacteur: 1, slaBonus: 0 })
    : { facteur: 1, mttrFacteur: 1, slaBonus: 0 }

  const facteurRole =
    {
      [ROLES.CLIENT]: 0.22,
      [ROLES.TECHNICIEN]: 0.35,
      [ROLES.ORGANISATEUR]: 0.85,
      [ROLES.ADMINISTRATEUR]: 1,
    }[role] ?? 1

  const facteur = coeffPeriode * facteurRole * profilEvt.facteur

  const parStatut = {
    [STATUTS_TICKET.NOUVEAU]: Math.max(1, echelonner(4, facteur)),
    [STATUTS_TICKET.OUVERT]: Math.max(1, echelonner(5, facteur)),
    [STATUTS_TICKET.AFFECTE]: Math.max(1, echelonner(6, facteur)),
    [STATUTS_TICKET.EN_COURS]: Math.max(1, echelonner(8, facteur)),
    [STATUTS_TICKET.RESOLU]: Math.max(1, echelonner(11, facteur)),
    [STATUTS_TICKET.CLOTURE]: Math.max(1, echelonner(14, facteur)),
  }

  // Un technicien ne voit que les tickets déjà affectés ou plus avancés.
  if (role === ROLES.TECHNICIEN) {
    parStatut[STATUTS_TICKET.NOUVEAU] = 0
    parStatut[STATUTS_TICKET.OUVERT] = 0
  }

  const totalTickets = Object.values(parStatut).reduce((somme, n) => somme + n, 0)

  const parPriorite = [
    { priorite: PRIORITES.CRITIQUE, total: Math.max(1, Math.round(totalTickets * 0.14)) },
    { priorite: PRIORITES.HAUTE, total: Math.max(1, Math.round(totalTickets * 0.28)) },
    { priorite: PRIORITES.MOYENNE, total: Math.max(1, Math.round(totalTickets * 0.38)) },
    {
      priorite: PRIORITES.BASSE,
      total: Math.max(
        1,
        totalTickets -
          Math.round(totalTickets * 0.14) -
          Math.round(totalTickets * 0.28) -
          Math.round(totalTickets * 0.38),
      ),
    },
  ]

  const ajusterSla = (base) => Math.max(60, Math.min(99, base + profilEvt.slaBonus))
  const slaCritique = ajusterSla(82)
  const slaHaute = ajusterSla(89)
  const slaMoyenne = ajusterSla(95)
  const slaBasse = ajusterSla(98)

  const tauxRespectSlaParPriorite = [
    { priorite: PRIORITES.CRITIQUE, respectes: slaCritique, horsDelai: 100 - slaCritique },
    { priorite: PRIORITES.HAUTE, respectes: slaHaute, horsDelai: 100 - slaHaute },
    { priorite: PRIORITES.MOYENNE, respectes: slaMoyenne, horsDelai: 100 - slaMoyenne },
    { priorite: PRIORITES.BASSE, respectes: slaBasse, horsDelai: 100 - slaBasse },
  ]

  const ticketsEnRetard =
    role === ROLES.CLIENT
      ? Math.max(0, Math.round(totalTickets * 0.05))
      : Math.max(1, Math.round(totalTickets * 0.09))

  const tauxRespectSlaGlobal = Math.max(
    75,
    Math.min(
      99,
      Math.round(((totalTickets - ticketsEnRetard) / Math.max(1, totalTickets)) * 100) +
        profilEvt.slaBonus,
    ),
  )

  // Temps moyen de résolution (MTTR en minutes), cohérent avec les délais SLA (2 h – 72 h).
  const mttrBaseRole =
    {
      [ROLES.CLIENT]: 250,
      [ROLES.TECHNICIEN]: 185,
      [ROLES.ORGANISATEUR]: 215,
      [ROLES.ADMINISTRATEUR]: 210,
    }[role] ?? 210
  const modificateurPeriodeMttr = periode === '7j' ? 0.94 : periode === '90j' ? 1.07 : 1
  const mttrMinutes = Math.max(
    35,
    Math.round(mttrBaseRole * modificateurPeriodeMttr * profilEvt.mttrFacteur),
  )

  // Période précédente simulée de façon déterministe pour calculer les badges de variation.
  const ratioVolumePrec = periode === '7j' ? 0.89 : periode === '90j' ? 0.94 : 0.91
  const ratioRetardPrec = periode === '7j' ? 1.18 : periode === '90j' ? 1.08 : 1.15
  const ecartSlaPrec = periode === '7j' ? -3 : periode === '90j' ? -1 : -2
  const ratioMttrPrec = periode === '7j' ? 1.11 : periode === '90j' ? 0.96 : 1.09

  const periodePrecedente = {
    totalTickets: Math.max(1, Math.round(totalTickets * ratioVolumePrec)),
    enCoursTraitement: Math.max(
      1,
      Math.round(
        (parStatut[STATUTS_TICKET.NOUVEAU] +
          parStatut[STATUTS_TICKET.OUVERT] +
          parStatut[STATUTS_TICKET.AFFECTE] +
          parStatut[STATUTS_TICKET.EN_COURS]) *
          0.95,
      ),
    ),
    affectesActifs: Math.max(
      1,
      Math.round(
        (parStatut[STATUTS_TICKET.AFFECTE] + parStatut[STATUTS_TICKET.EN_COURS]) * 0.92,
      ),
    ),
    resolusEtClotures: Math.max(
      1,
      Math.round((parStatut[STATUTS_TICKET.RESOLU] + parStatut[STATUTS_TICKET.CLOTURE]) * 0.88),
    ),
    resolus: Math.max(1, Math.round(parStatut[STATUTS_TICKET.RESOLU] * 0.9)),
    enRetard: Math.max(0, Math.round(ticketsEnRetard * ratioRetardPrec)),
    tauxRespectSla: Math.max(70, Math.min(99, tauxRespectSlaGlobal + ecartSlaPrec)),
    mttrMinutes: Math.max(30, Math.round(mttrMinutes * ratioMttrPrec)),
  }

  const evolution = (EVOLUTION_BASE[periode] ?? EVOLUTION_BASE['30j']).map((point) => ({
    libelle: formaterLibelleEvolution(point, langue),
    crees: Math.max(1, Math.round(point.crees * facteurRole * profilEvt.facteur)),
    resolus: Math.max(1, Math.round(point.resolus * facteurRole * profilEvt.facteur)),
  }))

  const multCharge = (periode === '7j' ? 1 : periode === '30j' ? 2 : 3) * profilEvt.facteur
  const chargeTechniciens = CHARGE_TECHNICIENS_BASE.map((tech) => ({
    ...tech,
    affectes: Math.max(1, Math.round(tech.affectes * multCharge)),
    enCours: Math.max(1, Math.round(tech.enCours * multCharge)),
    enRetard: tech.enRetard > 0 ? Math.max(1, Math.round(tech.enRetard * Math.min(2, multCharge))) : 0,
  }))

  let ticketsRecentsFiltres = TICKETS_RECENTS_BASE
  if (role === ROLES.CLIENT) {
    ticketsRecentsFiltres = ticketsRecentsFiltres.filter((t) => t.demandeur === 'Karim Alaoui')
  } else if (role === ROLES.TECHNICIEN) {
    ticketsRecentsFiltres = ticketsRecentsFiltres.filter((t) => t.technicien === 'Yassine Idrissi')
  }
  if (aFiltreEvenement) {
    ticketsRecentsFiltres = ticketsRecentsFiltres.filter((t) => t.evenementId === idEvenementNum)
  }

  // Remplace les métadonnées internes SLA par le libellé localisé prêt à afficher.
  const ticketsRecents = ticketsRecentsFiltres.map(
    ({ slaType, slaMinutes, ...ticket }) => ({
      ...ticket,
      slaLibelle: formaterSlaTicketDemo({ slaType, slaMinutes }, langue),
    }),
  )

  return {
    periode,
    evenementId: aFiltreEvenement ? idEvenementNum : null,
    indicateurs: {
      totalTickets,
      nouveaux: parStatut[STATUTS_TICKET.NOUVEAU],
      ouverts: parStatut[STATUTS_TICKET.OUVERT],
      affectes: parStatut[STATUTS_TICKET.AFFECTE],
      enCours: parStatut[STATUTS_TICKET.EN_COURS],
      resolus: parStatut[STATUTS_TICKET.RESOLU],
      clotures: parStatut[STATUTS_TICKET.CLOTURE],
      enRetard: ticketsEnRetard,
      tauxRespectSla: tauxRespectSlaGlobal,
      mttrMinutes,
      evenementsActifs: aFiltreEvenement ? 1 : role === ROLES.CLIENT ? 4 : 6,
      utilisateursActifs: 42,
    },
    periodePrecedente,
    parStatut,
    parPriorite,
    evolution,
    slaParPriorite: tauxRespectSlaParPriorite,
    chargeTechniciens,
    ticketsRecents,
  }
}
