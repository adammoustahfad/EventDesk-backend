import { expect, test } from '@playwright/test'
import {
  attacherSurveillanceQualite,
  connecterEnDemo,
  selectionnerOptionRadix,
} from './helpers/auth'

/**
 * Lit la valeur numérique affichée dans une carte KPI identifiée par son libellé.
 */
/**
 * Attend la stabilisation de la carte KPI (après l'animation du compteur) et retourne sa valeur.
 */
async function attendreValeurCompteur(page, libelleKpi, valeurAttendue) {
  const carte = page.locator(`[data-kpi="${libelleKpi}"]`).first()
  await expect(carte).toBeVisible()
  if (typeof valeurAttendue === 'number') {
    await expect(carte.locator('span[data-valeur]')).toHaveText(String(valeurAttendue))
    return valeurAttendue
  }
  const valeurCible = await carte.locator('span[data-valeur]').getAttribute('data-valeur')
  await expect(carte.locator('span[data-valeur]')).toHaveText(String(valeurCible))
  return Number.parseInt(valeurCible ?? '0', 10)
}

test.describe('Page Événements — compteurs, recherche, filtres, pagination, détail et création', () => {
  test('affiche les 4 compteurs cohérents, filtre par recherche/statut/archivage/tri et pagine', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')
    await page
      .getByRole('navigation', { name: 'Menu principal' })
      .getByRole('link', { name: 'Événements' })
      .click()
    await expect(page).toHaveURL(/\/evenements$/)

    const cartesEvenements = page.locator('article')
    await expect(cartesEvenements.first()).toBeVisible()

    // 1. Vérification des 4 compteurs de synthèse.
    const actifs = await attendreValeurCompteur(page, 'Événements actifs', 7)
    const enCours = await attendreValeurCompteur(page, 'En cours')
    const aVenir = await attendreValeurCompteur(page, 'À venir', 4)
    const archives = await attendreValeurCompteur(page, 'Archivés', 2)

    expect(enCours).toBeGreaterThanOrEqual(1)
    expect(enCours + aVenir).toBeLessThanOrEqual(actifs)
    expect(archives).toBe(2)

    // 2. Pagination sur les 7 événements actifs (6 par page => 2 pages).
    await expect(cartesEvenements).toHaveCount(6)
    await expect(page.getByText('Affichage de 1 à 6 sur 7 éléments')).toBeVisible()
    await page.getByRole('button', { name: 'Page 2' }).click()
    await expect(cartesEvenements).toHaveCount(1)
    await expect(page.getByText('Affichage de 7 à 7 sur 7 éléments')).toBeVisible()
    await page.getByRole('button', { name: 'Page 1' }).click()
    await expect(cartesEvenements).toHaveCount(6)

    // 3. Recherche par titre, par lieu, par organisateur puis terme inexistant.
    const champRecherche = page.locator('#filtre-evenements-recherche')

    await champRecherche.fill('Hackathon')
    await expect(cartesEvenements).toHaveCount(1)
    await expect(page.getByRole('link', { name: 'Hackathon Printemps EventDesk' })).toBeVisible()

    await champRecherche.fill('Auditorium B')
    await expect(cartesEvenements).toHaveCount(1)
    await expect(page.getByRole('link', { name: 'Conférence Cybersécurité & Réseaux' })).toBeVisible()

    await champRecherche.fill('Admin EventDesk')
    await expect(cartesEvenements).toHaveCount(2)
    await expect(page.getByRole('link', { name: 'Salon Recrutement IT & Stages' })).toBeVisible()

    await champRecherche.fill('evenement-introuvable-xyz')
    await expect(page.getByText('Aucun événement trouvé')).toBeVisible()

    // Réinitialisation des filtres.
    await page.getByRole('button', { name: 'Réinitialiser les filtres' }).first().click()
    await expect(cartesEvenements).toHaveCount(6)

    // 4. Filtres Calendrier, Archivage et Tri.
    await selectionnerOptionRadix(page, 'Filtrer par calendrier', 'À venir')
    await expect(cartesEvenements).toHaveCount(4)

    await selectionnerOptionRadix(page, 'Filtrer par calendrier', 'En cours')
    await expect(cartesEvenements).toHaveCount(enCours)

    await selectionnerOptionRadix(page, 'Filtrer par calendrier', 'Tous statuts')
    await selectionnerOptionRadix(page, 'Filtrer par archivage', 'Archivés')
    await expect(cartesEvenements).toHaveCount(2)
    await expect(page.getByRole('link', { name: /Remise des Diplômes/i })).toBeVisible()

    await selectionnerOptionRadix(page, 'Filtrer par archivage', 'Actifs uniquement')
    await selectionnerOptionRadix(page, 'Trier les événements', 'Titre (A → Z)')
    const premierTitreTrie = await cartesEvenements.first().locator('h2 a').innerText()
    expect(premierTitreTrie).toBe('Atelier Cloud & DevOps Symfony')

    await selectionnerOptionRadix(page, 'Trier les événements', 'Date (ancien)')
    const premierTitreAncien = await cartesEvenements.first().locator('h2 a').innerText()
    expect(premierTitreAncien).toBe('Séminaire Intelligence Artificielle Appliquée')

    // 5. Bascule vers la vue Tableau puis retour en Cartes.
    await page.getByRole('button', { name: 'Affichage en tableau' }).click()
    await expect(page.locator('tbody tr')).toHaveCount(6)
    await page.getByRole('button', { name: 'Affichage en cartes' }).click()
    await expect(cartesEvenements).toHaveCount(6)

    sonde.verifierAucuneErreur()
  })

  test('ouvre le détail d’un événement et valide/crée un nouvel événement', async ({ page }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')
    await page.goto('/evenements')
    const cartesEvenements = page.locator('article')
    await expect(cartesEvenements.first()).toBeVisible()

    // 1. Ouverture d'un événement via "Voir les détails".
    const premiereCarte = cartesEvenements.first()
    const titreAttendu = await premiereCarte.locator('h2 a').innerText()
    await premiereCarte.getByRole('link', { name: 'Voir les détails' }).click()

    await expect(page).toHaveURL(/\/evenements\/\d+$/)
    await expect(page.getByRole('heading', { level: 1, name: titreAttendu })).toBeVisible()
    await expect(page.getByText('Informations générales')).toBeVisible()
    await expect(page.getByText(/Tickets associés/)).toBeVisible()

    // Retour à la liste des événements.
    await page.getByRole('link', { name: 'Retour aux événements' }).click()
    await expect(page).toHaveURL(/\/evenements$/)

    // 2. Création via le bouton "Nouvel événement" (d'abord test des validations).
    const actifsAvant = await attendreValeurCompteur(page, 'Événements actifs', 7)
    await page.getByRole('button', { name: 'Nouvel événement' }).click()
    const dialogue = page.getByRole('dialog')
    await expect(dialogue).toBeVisible()

    // Soumission vide : erreurs de validation affichées.
    await dialogue.getByRole('button', { name: "Créer l'événement" }).click()
    await expect(dialogue.getByText("Le titre de l'événement est obligatoire.")).toBeVisible()
    await expect(dialogue.getByText('Le lieu est obligatoire.')).toBeVisible()

    // Test date de fin antérieure à la date de début.
    await dialogue.locator('#evt-titre').fill('Sommet QA & Performance EventDesk')
    await dialogue.locator('#evt-lieu').fill('Campus Innovation — Salle E2E')
    await dialogue.locator('#evt-debut').fill('2026-12-28T10:00')
    await dialogue.locator('#evt-fin').fill('2026-12-28T09:00')
    await dialogue
      .locator('#evt-description')
      .fill('Atelier complet de tests automatisés et d’optimisation frontend.')
    await dialogue.getByRole('button', { name: "Créer l'événement" }).click()
    await expect(
      dialogue.getByText('La date de fin doit être postérieure à la date de début.'),
    ).toBeVisible()

    // Correction de la date de fin et création valide.
    await dialogue.locator('#evt-fin').fill('2026-12-28T17:30')
    await dialogue.getByRole('button', { name: "Créer l'événement" }).click()

    await expect(dialogue).toBeHidden()
    await expect(
      page.getByRole('link', { name: 'Sommet QA & Performance EventDesk' }),
    ).toBeVisible()

    await attendreValeurCompteur(page, 'Événements actifs', actifsAvant + 1)

    sonde.verifierAucuneErreur()
  })
})
