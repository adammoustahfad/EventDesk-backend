import {
  CalendarDays,
  LayoutDashboard,
  SlidersHorizontal,
  Ticket,
  UserCog,
  Users,
} from 'lucide-react'
import { traduire } from '@/i18n/traduction'
import { ROLES } from './constantes'

/**
 * Menus de navigation de la sidebar, de la barre mobile et du fil d'Ariane,
 * adaptés selon le rôle connecté et la langue active (FR / EN).
 *
 * Attention : ce menu ne sert qu'à l'affichage. Les autorisations réelles
 * restent vérifiées côté backend Symfony.
 */

const STRUCTURE_SECTIONS = {
  [ROLES.CLIENT]: [
    {
      cleTitre: 'navigation.sectionPrincipal',
      elements: [
        { cle: 'navigation.tableauDeBord', chemin: '/tableau-de-bord', icone: LayoutDashboard },
        { cle: 'navigation.evenements', chemin: '/evenements', icone: CalendarDays },
        { cle: 'navigation.mesTickets', chemin: '/tickets', icone: Ticket },
      ],
    },
    {
      cleTitre: 'navigation.sectionCompte',
      elements: [{ cle: 'navigation.profilEtPreferences', chemin: '/profil', icone: UserCog }],
    },
  ],
  [ROLES.TECHNICIEN]: [
    {
      cleTitre: 'navigation.sectionPrincipal',
      elements: [
        { cle: 'navigation.tableauDeBord', chemin: '/tableau-de-bord', icone: LayoutDashboard },
        { cle: 'navigation.ticketsAffectes', chemin: '/tickets', icone: Ticket },
      ],
    },
    {
      cleTitre: 'navigation.sectionCompte',
      elements: [{ cle: 'navigation.profilEtPreferences', chemin: '/profil', icone: UserCog }],
    },
  ],
  [ROLES.ORGANISATEUR]: [
    {
      cleTitre: 'navigation.sectionPrincipal',
      elements: [
        { cle: 'navigation.tableauDeBord', chemin: '/tableau-de-bord', icone: LayoutDashboard },
        { cle: 'navigation.evenements', chemin: '/evenements', icone: CalendarDays },
        { cle: 'navigation.tickets', chemin: '/tickets', icone: Ticket },
      ],
    },
    {
      cleTitre: 'navigation.sectionCompte',
      elements: [{ cle: 'navigation.profilEtPreferences', chemin: '/profil', icone: UserCog }],
    },
  ],
  [ROLES.ADMINISTRATEUR]: [
    {
      cleTitre: 'navigation.sectionPrincipal',
      elements: [
        { cle: 'navigation.tableauDeBord', chemin: '/tableau-de-bord', icone: LayoutDashboard },
        { cle: 'navigation.evenements', chemin: '/evenements', icone: CalendarDays },
        { cle: 'navigation.tickets', chemin: '/tickets', icone: Ticket },
      ],
    },
    {
      cleTitre: 'navigation.sectionAdministration',
      elements: [
        { cle: 'navigation.utilisateurs', chemin: '/utilisateurs', icone: Users },
        { cle: 'navigation.slaEtWorkflow', chemin: '/parametres', icone: SlidersHorizontal },
      ],
    },
    {
      cleTitre: 'navigation.sectionCompte',
      elements: [{ cle: 'navigation.profilEtPreferences', chemin: '/profil', icone: UserCog }],
    },
  ],
}

/**
 * Retourne les sections de menu à afficher pour un rôle et une langue donnés.
 * L'accès aux notifications reste dédié à la cloche d'en-tête (MenuNotifications).
 */
export function recupererMenuPourRole(role, langue = 'fr') {
  const sections = STRUCTURE_SECTIONS[role] ?? []
  return sections.map((section) => ({
    titre: traduire(section.cleTitre, langue),
    elements: section.elements.map((element) => ({
      libelle: traduire(element.cle, langue),
      chemin: element.chemin,
      icone: element.icone,
    })),
  }))
}

/**
 * Retourne les 4 onglets prioritaires pour la barre de navigation inférieure mobile.
 */
export function recupererNavigationMobilePourRole(role, langue = 'fr') {
  if (role === ROLES.TECHNICIEN) {
    return [
      { libelle: traduire('navigation.tableauDeBord', langue), chemin: '/tableau-de-bord', icone: LayoutDashboard },
      { libelle: traduire('navigation.tickets', langue), chemin: '/tickets', icone: Ticket },
      { libelle: traduire('navigation.monProfil', langue), chemin: '/profil', icone: UserCog },
    ]
  }
  if (role === ROLES.ADMINISTRATEUR) {
    return [
      { libelle: traduire('navigation.tableauDeBord', langue), chemin: '/tableau-de-bord', icone: LayoutDashboard },
      { libelle: traduire('navigation.evenements', langue), chemin: '/evenements', icone: CalendarDays },
      { libelle: traduire('navigation.tickets', langue), chemin: '/tickets', icone: Ticket },
      { libelle: traduire('navigation.utilisateurs', langue), chemin: '/utilisateurs', icone: Users },
    ]
  }
  return [
    { libelle: traduire('navigation.tableauDeBord', langue), chemin: '/tableau-de-bord', icone: LayoutDashboard },
    { libelle: traduire('navigation.evenements', langue), chemin: '/evenements', icone: CalendarDays },
    { libelle: traduire('navigation.tickets', langue), chemin: '/tickets', icone: Ticket },
    { libelle: traduire('navigation.monProfil', langue), chemin: '/profil', icone: UserCog },
  ]
}

const SECTIONS_FIL_ARIANE = {
  'tableau-de-bord': { cle: 'navigation.tableauDeBord', chemin: '/tableau-de-bord' },
  evenements: {
    cle: 'navigation.evenements',
    chemin: '/evenements',
    cleDetail: 'navigation.detailEvenement',
  },
  tickets: {
    cle: 'navigation.tickets',
    chemin: '/tickets',
    cleDetail: 'navigation.detailTicket',
  },
  utilisateurs: { cle: 'navigation.utilisateurs', chemin: '/utilisateurs' },
  parametres: { cle: 'navigation.slaEtWorkflow', chemin: '/parametres' },
  notifications: { cle: 'navigation.notifications', chemin: '/notifications' },
  profil: { cle: 'navigation.profilEtPreferences', chemin: '/profil' },
  'acces-refuse': { cle: 'navigation.accesRefuse', chemin: null },
}

/**
 * Construit le fil d'Ariane (breadcrumbs) affiché dans le Header à partir du chemin courant.
 */
export function construireFilAriane(pathname, langue = 'fr') {
  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0) {
    return [{ libelle: traduire('navigation.tableauDeBord', langue), chemin: null }]
  }

  const section = SECTIONS_FIL_ARIANE[segments[0]]
  if (!section) {
    return [{ libelle: traduire('navigation.pageIntrouvable', langue), chemin: null }]
  }

  if (segments.length > 1 && section.cleDetail) {
    return [
      { libelle: traduire(section.cle, langue), chemin: section.chemin },
      { libelle: traduire(section.cleDetail, langue), chemin: null },
    ]
  }

  return [{ libelle: traduire(section.cle, langue), chemin: null }]
}

/**
 * Détermine l'action principale contextuelle mise en valeur dans le Header
 * selon la page active, le rôle connecté et la langue.
 */
export function recupererActionRapideHeader(pathname, role, langue = 'fr') {
  const peutGererEvents = role === ROLES.ORGANISATEUR || role === ROLES.ADMINISTRATEUR
  const peutCreerTicket = role && role !== ROLES.TECHNICIEN

  if (pathname.startsWith('/evenements') && peutGererEvents) {
    return { libelle: traduire('navigation.nouvelEvenement', langue), chemin: '/evenements?creer=1' }
  }

  if (peutCreerTicket) {
    return { libelle: traduire('navigation.nouveauTicket', langue), chemin: '/tickets?creer=1' }
  }

  return null
}
