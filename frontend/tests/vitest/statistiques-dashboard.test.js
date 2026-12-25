import { describe, expect, it } from 'vitest'
import { genererDonneesDashboardDemo } from '@/services/mock/dashboardDemo'
import { ROLES, STATUTS_TICKET } from '@/utils/constantes'
import {
  calculerMttrMinutes,
  calculerVariationPourcent,
  construireBadgeVariation,
  formaterMttr,
  genererContenuCsvStatistiques,
} from '@/utils/statistiques'

describe('Statistiques du tableau de bord — tendances, MTTR et export CSV', () => {
  it('calcule correctement les pourcentages de variation', () => {
    expect(calculerVariationPourcent(112, 100)).toBe(12)
    expect(calculerVariationPourcent(85, 100)).toBe(-15)
    expect(calculerVariationPourcent(50, 50)).toBe(0)
    expect(calculerVariationPourcent(0, 0)).toBe(0)
    expect(calculerVariationPourcent(4, 0)).toBe(100)
  })

  it('applique la bonne polarité sémantique aux badges de variation', () => {
    // Polarité standard : hausse positive (vert), baisse négative (rouge)
    expect(construireBadgeVariation(120, 100)).toEqual({
      ecart: 20,
      libelle: '+20 %',
      sens: 'positif',
      fleche: 'haut',
    })
    expect(construireBadgeVariation(80, 100)).toEqual({
      ecart: -20,
      libelle: '-20 %',
      sens: 'negatif',
      fleche: 'bas',
    })

    // Polarité inversée (ex. retards SLA ou MTTR) : une baisse est positive (vert)
    expect(construireBadgeVariation(4, 5, { inverserSens: true })).toEqual({
      ecart: -20,
      libelle: '-20 %',
      sens: 'positif',
      fleche: 'bas',
    })
    expect(construireBadgeVariation(6, 5, { inverserSens: true })).toEqual({
      ecart: 20,
      libelle: '+20 %',
      sens: 'negatif',
      fleche: 'haut',
    })

    // Mode points de pourcentage (ex. taux de respect SLA)
    expect(construireBadgeVariation(94, 91, { modePoints: true })).toEqual({
      ecart: 3,
      libelle: '+3 pts',
      sens: 'positif',
      fleche: 'haut',
    })
    expect(construireBadgeVariation(88, 92, { modePoints: true })).toEqual({
      ecart: -4,
      libelle: '-4 pts',
      sens: 'negatif',
      fleche: 'bas',
    })

    // Stabilité
    expect(construireBadgeVariation(90, 90, { modePoints: true })).toEqual({
      ecart: 0,
      libelle: '0 pts',
      sens: 'neutre',
      fleche: 'stable',
    })
  })

  it('calcule et formate le temps moyen de résolution (MTTR) en FR et EN', () => {
    expect(calculerMttrMinutes([])).toBeNull()
    expect(
      calculerMttrMinutes([
        { dateCreation: '2026-05-01T10:00:00Z', dateResolution: null },
        { dateCreation: '2026-05-01T12:00:00Z', dateResolution: '2026-05-01T11:00:00Z' },
      ]),
    ).toBeNull()

    // Moyenne de 60 min et 180 min => 120 min
    const mttr = calculerMttrMinutes([
      { dateCreation: '2026-05-01T10:00:00Z', dateResolution: '2026-05-01T11:00:00Z' },
      { dateCreation: '2026-05-01T10:00:00Z', dateResolution: '2026-05-01T13:00:00Z' },
      { dateCreation: '2026-05-01T10:00:00Z' }, // ignoré
    ])
    expect(mttr).toBe(120)

    // Formatages FR et EN
    expect(formaterMttr(null, 'fr')).toBe('—')
    expect(formaterMttr(0, 'fr')).toBe('—')
    expect(formaterMttr(45, 'fr')).toBe('45 min')
    expect(formaterMttr(120, 'fr')).toBe('2 h')
    expect(formaterMttr(215, 'fr')).toBe('3 h 35')
    expect(formaterMttr(1680, 'fr')).toBe('1 j 4 h')
    expect(formaterMttr(1680, 'en')).toBe('1 d 4 h')
  })

  it('génère des statistiques de démonstration cohérentes avec période précédente, MTTR et filtre événement', () => {
    const globalAdmin = genererDonneesDashboardDemo(ROLES.ADMINISTRATEUR, '30j')
    const evt1Admin = genererDonneesDashboardDemo(ROLES.ADMINISTRATEUR, '30j', 1)
    const tech = genererDonneesDashboardDemo(ROLES.TECHNICIEN, '30j')

    // Présence des champs MTTR et période précédente
    expect(globalAdmin.indicateurs.mttrMinutes).toBeGreaterThan(0)
    expect(globalAdmin.periodePrecedente).toBeTruthy()
    expect(globalAdmin.periodePrecedente.totalTickets).toBeGreaterThan(0)
    expect(globalAdmin.periodePrecedente.mttrMinutes).toBeGreaterThan(0)

    // Règle métier technicien : pas de tickets NOUVEAU ni OUVERT
    expect(tech.parStatut[STATUTS_TICKET.NOUVEAU]).toBe(0)
    expect(tech.parStatut[STATUTS_TICKET.OUVERT]).toBe(0)

    // Filtrage par événement #1 : volumes réduits, 1 événement actif, tickets récents filtrés
    expect(evt1Admin.evenementId).toBe(1)
    expect(evt1Admin.indicateurs.evenementsActifs).toBe(1)
    expect(evt1Admin.indicateurs.totalTickets).toBeLessThan(globalAdmin.indicateurs.totalTickets)
    expect(evt1Admin.ticketsRecents.length).toBeGreaterThan(0)
    expect(evt1Admin.ticketsRecents.every((t) => t.evenementId === 1)).toBe(true)

    // Localisation dynamique des axes d'évolution et libellés SLA en FR / EN / AR
    const demoFr = genererDonneesDashboardDemo(ROLES.ADMINISTRATEUR, '30j', null, 'fr')
    const demoEn = genererDonneesDashboardDemo(ROLES.ADMINISTRATEUR, '30j', null, 'en')
    const demoAr = genererDonneesDashboardDemo(ROLES.ADMINISTRATEUR, '30j', null, 'ar')

    expect(demoFr.evolution[0].libelle).toBe('Sem. 1')
    expect(demoEn.evolution[0].libelle).toBe('Week 1')
    expect(demoAr.evolution[0].libelle).toBe('الأسبوع 1')

    expect(demoFr.ticketsRecents[0].slaLibelle).toBe('45 min restantes')
    expect(demoEn.ticketsRecents[0].slaLibelle).toBe('45 min remaining')
    expect(demoAr.ticketsRecents[0].slaLibelle).toBe('متبقي 45 د')

    expect(demoFr.ticketsRecents[1].slaLibelle).toBe('Retard de 25 min')
    expect(demoEn.ticketsRecents[1].slaLibelle).toBe('Overdue by 25 min')
    expect(demoAr.ticketsRecents[1].slaLibelle).toBe('تأخر بـ 25 د')
  })

  it('génère un CSV UTF-8 BOM complet et protégé contre les injections de formules', () => {
    const donnees = genererDonneesDashboardDemo(ROLES.ORGANISATEUR, '7j', 1)

    const csvFr = genererContenuCsvStatistiques(donnees, {
      periodeLibelle: '7 derniers jours',
      evenementLibelle: '=SUM(A1:A5)',
      langue: 'fr',
    })

    expect(csvFr.startsWith('\uFEFF')).toBe(true)
    expect(csvFr).toContain('EventDesk — Rapport analytique du tableau de bord')
    expect(csvFr).toContain('Temps moyen (MTTR)')
    expect(csvFr).toContain('Respect des SLA')
    // Protection CSV injection : une cellule commençant par `=` est préfixée par `'`
    expect(csvFr).toContain("'=SUM(A1:A5)")

    const csvEn = genererContenuCsvStatistiques(donnees, {
      periodeLibelle: 'Last 7 days',
      evenementLibelle: 'Engineering Forum',
      langue: 'en',
    })
    expect(csvEn).toContain('EventDesk — Dashboard Analytics Report')
    expect(csvEn).toContain('Avg. resolution (MTTR)')
  })
})
