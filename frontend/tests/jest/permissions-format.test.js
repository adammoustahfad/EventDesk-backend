import { describe, expect, it } from '@jest/globals'
import { ROLES } from '@/utils/constantes'
import {
  determinerStatutEvenement,
  extraireVignetteDate,
  formaterDate,
  formaterPlageDates,
} from '@/utils/formatDate'
import { calculerInitiales } from '@/utils/formatTexte'
import {
  construireFilAriane,
  recupererMenuPourRole,
  recupererNavigationMobilePourRole,
} from '@/utils/navigation'
import {
  peutAccederAuChemin,
  peutAffecterTicket,
  peutConfigurerParametres,
  peutConsulterEvenement,
  peutConsulterTicket,
  peutGererEvenements,
  peutGererUtilisateurs,
  peutVoirNotesInternes,
  recupererRouteAccueilPourRole,
  verifierAutorisation,
} from '@/utils/permissions'

describe('Permissions, navigation et utilitaires EventDesk (Jest)', () => {
  const client = { id: 1, role: ROLES.CLIENT }
  const technicien = { id: 2, role: ROLES.TECHNICIEN }
  const organisateur = { id: 3, role: ROLES.ORGANISATEUR }
  const admin = { id: 4, role: ROLES.ADMINISTRATEUR }

  it('redirige chaque rôle vers sa page d’accueil dédiée', () => {
    expect(recupererRouteAccueilPourRole(ROLES.CLIENT)).toBe('/evenements')
    expect(recupererRouteAccueilPourRole(ROLES.TECHNICIEN)).toBe('/tickets')
    expect(recupererRouteAccueilPourRole(ROLES.ORGANISATEUR)).toBe('/tableau-de-bord')
    expect(recupererRouteAccueilPourRole(ROLES.ADMINISTRATEUR)).toBe('/tableau-de-bord')
  })

  it('applique strictement le cloisonnement RBAC sur les routes et actions métier', () => {
    expect(verifierAutorisation(admin, [ROLES.ADMINISTRATEUR])).toBe(true)
    expect(verifierAutorisation(client, [ROLES.ADMINISTRATEUR])).toBe(false)

    expect(peutAccederAuChemin(client, '/utilisateurs')).toBe(false)
    expect(peutAccederAuChemin(technicien, '/utilisateurs')).toBe(false)
    expect(peutAccederAuChemin(organisateur, '/utilisateurs')).toBe(false)
    expect(peutAccederAuChemin(admin, '/utilisateurs')).toBe(true)

    expect(peutAccederAuChemin(client, '/parametres')).toBe(false)
    expect(peutAccederAuChemin(technicien, '/parametres')).toBe(false)
    expect(peutAccederAuChemin(organisateur, '/parametres')).toBe(false)
    expect(peutAccederAuChemin(admin, '/parametres')).toBe(true)

    expect(peutAccederAuChemin(technicien, '/evenements')).toBe(false)
    expect(peutAccederAuChemin(client, '/evenements')).toBe(true)

    expect(peutGererUtilisateurs(admin)).toBe(true)
    expect(peutGererUtilisateurs(organisateur)).toBe(false)
    expect(peutConfigurerParametres(admin)).toBe(true)
    expect(peutConfigurerParametres(organisateur)).toBe(false)

    expect(peutVoirNotesInternes(client)).toBe(false)
    expect(peutVoirNotesInternes(technicien)).toBe(true)
    expect(peutAffecterTicket(organisateur)).toBe(true)
    expect(peutAffecterTicket(technicien)).toBe(false)
    expect(peutGererEvenements(organisateur)).toBe(true)
    expect(peutGererEvenements(client)).toBe(false)

    // Cloisonnement par ticket et par événement archivé.
    expect(peutConsulterTicket(client, { demandeurId: 1, technicienId: 2, archive: false })).toBe(
      true,
    )
    expect(peutConsulterTicket(client, { demandeurId: 21, technicienId: 2, archive: false })).toBe(
      false,
    )
    expect(
      peutConsulterTicket(technicien, { demandeurId: 21, technicienId: 2, archive: false }),
    ).toBe(true)
    expect(
      peutConsulterTicket(technicien, { demandeurId: 1, technicienId: 13, archive: false }),
    ).toBe(false)
    expect(peutConsulterEvenement(client, { id: 8, archive: true })).toBe(false)

    // Aucune entrée /utilisateurs ni /parametres dans les menus non-Admin.
    for (const roleNonAdmin of [ROLES.CLIENT, ROLES.TECHNICIEN, ROLES.ORGANISATEUR]) {
      const cheminsSidebar = recupererMenuPourRole(roleNonAdmin).flatMap((s) =>
        s.elements.map((e) => e.chemin),
      )
      const cheminsMobile = recupererNavigationMobilePourRole(roleNonAdmin).map((e) => e.chemin)
      expect(cheminsSidebar).not.toContain('/utilisateurs')
      expect(cheminsSidebar).not.toContain('/parametres')
      expect(cheminsMobile).not.toContain('/utilisateurs')
    }
    expect(
      recupererNavigationMobilePourRole(ROLES.TECHNICIEN).map((e) => e.chemin),
    ).not.toContain('/evenements')
  })

  it('construit un menu principal sans Notifications ni section Développement', () => {
    const sectionsAdmin = recupererMenuPourRole(ROLES.ADMINISTRATEUR)
    const titresSections = sectionsAdmin.map((s) => s.titre)
    const libellesLiens = sectionsAdmin.flatMap((s) => s.elements.map((e) => e.libelle))

    expect(titresSections).toEqual(['Principal', 'Administration', 'Compte'])
    expect(titresSections).not.toContain('Développement')
    expect(libellesLiens).not.toContain('Notifications')
    expect(libellesLiens).not.toContain('Aperçu du design')
    expect(libellesLiens).toContain('Profil et préférences')
  })

  it('construit correctement le fil d’Ariane pour les pages de détail', () => {
    expect(construireFilAriane('/tickets/101')).toEqual([
      { libelle: 'Tickets', chemin: '/tickets' },
      { libelle: 'Détail du ticket', chemin: null },
    ])
    expect(construireFilAriane('/notifications')).toEqual([
      { libelle: 'Notifications', chemin: null },
    ])
  })

  it('calcule correctement les initiales et formate les dates', () => {
    expect(calculerInitiales('Salma Bennani')).toBe('SB')
    expect(calculerInitiales('Admin')).toBe('A')
    expect(calculerInitiales('')).toBe('?')

    expect(formaterDate('')).toBe('—')
    expect(formaterPlageDates('2026-12-21T09:00:00.000Z', '2026-12-21T17:00:00.000Z')).toContain(
      '·',
    )
    expect(extraireVignetteDate('invalide')).toEqual({ jour: '--', mois: '---' })

    expect(determinerStatutEvenement({ archive: true })).toBe('ARCHIVE')
    expect(
      determinerStatutEvenement({
        archive: false,
        dateDebut: new Date(Date.now() - 3600_000).toISOString(),
        dateFin: new Date(Date.now() + 3600_000).toISOString(),
      }),
    ).toBe('EN_COURS')
  })
})
