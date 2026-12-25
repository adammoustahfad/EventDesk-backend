import { expect, test } from '@playwright/test'
import {
  attacherSurveillanceQualite,
  connecterEnDemo,
  selectionnerOptionRadix,
} from './helpers/auth'

test.describe('Dashboard, Tickets, Administration et Responsive UI', () => {
  test('charge le tableau de bord, change la période et affiche les graphiques Recharts', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Tableau de bord administrateur' }),
    ).toBeVisible()

    // Vérifie que les graphiques Recharts sont bien montés dans le DOM.
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible()
    expect(await page.locator('.recharts-wrapper').count()).toBeGreaterThanOrEqual(4)

    // Teste le changement de période (7 j -> 90 j).
    await page.getByRole('button', { name: '7 j' }).click()
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible()
    await page.getByRole('button', { name: '90 j' }).click()
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible()

    sonde.verifierAucuneErreur()
  })

  test('filtre les tickets, crée un ticket dans une modale (Radix Select) et publie un commentaire', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })
    await menuPrincipal.getByRole('link', { name: 'Tickets' }).click()
    await expect(page).toHaveURL(/\/tickets$/)
    await expect(page.locator('tbody tr').first()).toBeVisible()

    // Filtre par recherche intelligente puis par Retard SLA.
    await page.locator('#filtre-tickets-recherche').fill('TCK-2026-')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.locator('#filtre-tickets-recherche').fill('')

    // Teste aussi la synchronisation du paramètre URL (?evenement=1) puis réinitialisation via la sidebar.
    await page.goto('/tickets?evenement=1')
    await expect(page.locator('#filtre-tickets-evenement')).toContainText('Forum Ingénierie 3IIR')
    await menuPrincipal.getByRole('link', { name: 'Tickets' }).click()
    await expect(page).toHaveURL(/\/tickets$/)
    await expect(page.locator('#filtre-tickets-evenement')).toContainText('Tous événements')

    await page.locator('#filtre-tickets-retard').click()
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.getByRole('button', { name: 'Réinitialiser les filtres' }).click()

    // Ouvre le menu d'actions de la première ligne et referme avec Échap.
    await page.locator('tbody tr').first().getByRole('button', { name: /Actions pour/i }).click()
    await expect(page.getByRole('menuitem', { name: 'Voir les détails' })).toBeVisible()
    await page.keyboard.press('Escape')

    // Création d'un nouveau ticket (valide aussi la visibilité du Select au-dessus du Dialog).
    await page.getByRole('button', { name: 'Nouveau ticket' }).click()
    const dialogue = page.getByRole('dialog')
    await expect(dialogue).toBeVisible()
    await dialogue.locator('#ticket-titre').fill('Micro HF muet dans l’amphithéâtre principal')
    await dialogue.locator('#ticket-evenement').click()
    await page.getByRole('option', { name: 'Forum Ingénierie 3IIR' }).click()
    await dialogue.locator('#ticket-priorite').click()
    await page.getByRole('option', { name: /Haute/i }).click()
    await dialogue
      .locator('#ticket-description')
      .fill('Le micro principal ne transmet plus de signal audio sur la console.')
    await dialogue.getByRole('button', { name: 'Créer le ticket' }).click()
    await expect(dialogue).toBeHidden()
    await expect(page.getByText(/a été créé avec succès\./i)).toBeVisible()

    // Bascule le tri sur "Plus récents" : le nouveau ticket doit apparaître en tête.
    await selectionnerOptionRadix(page, 'Trier les tickets', 'Plus récents')
    await expect(
      page.getByRole('link', { name: 'Micro HF muet dans l’amphithéâtre principal' }),
    ).toBeVisible()

    // Ouvre le détail du ticket #101 via recherche intelligente et publie un commentaire public.
    await page.locator('#filtre-tickets-recherche').fill('TCK-2026-101')
    await page.getByRole('link', { name: 'TCK-2026-101' }).click()
    await expect(page).toHaveURL(/\/tickets\/101$/)
    await expect(page.getByLabel('Workflow, SLA et métadonnées du ticket')).toBeVisible()

    const texteCommentaire = 'Vérification E2E : câble HDMI remplacé et testé en salle.'
    await page.locator('#nouveau-commentaire').fill(texteCommentaire)
    await page.getByRole('button', { name: 'Publier le commentaire' }).click()
    await expect(page.getByText(texteCommentaire)).toBeVisible()

    // Vérifie la présence et le contenu de l'onglet Historique.
    await page.getByRole('tab', { name: /Historique/i }).click()
    await expect(page.getByRole('tabpanel')).toContainText('Commentaire public ajouté')

    sonde.verifierAucuneErreur()
  })

  test('vérifie les pages Utilisateurs, SLA et workflow, Notifications et Profil', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })

    // 1. Utilisateurs : filtre rôle + modale détails (navigation SPA rapide).
    await menuPrincipal.getByRole('link', { name: 'Utilisateurs' }).click()
    await expect(page).toHaveURL(/\/utilisateurs$/)
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await selectionnerOptionRadix(page, 'Filtrer par rôle', 'Technicien')
    await expect(page.locator('tbody tr').first()).toContainText('Technicien')
    await page.getByRole('button', { name: 'Réinitialiser les filtres' }).click()
    await page.locator('tbody tr').first().getByRole('button', { name: 'Détails' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')

    // 2. Paramètres SLA : validation d'ordre incohérent + enregistrement valide.
    await menuPrincipal.getByRole('link', { name: 'SLA et workflow' }).click()
    await expect(page).toHaveURL(/\/parametres$/)
    await expect(page.locator('#sla-CRITIQUE')).toBeVisible()
    await page.locator('#sla-CRITIQUE').fill('12')
    await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click()
    await expect(page.getByText(/Critique ≤ Haute ≤ Moyenne ≤ Basse/i)).toBeVisible()
    await page.getByRole('button', { name: 'Valeurs cahier des charges' }).click()
    await page.getByRole('button', { name: 'Enregistrer les paramètres' }).click()

    // 3. Notifications : accès depuis le centre de notifications du Header + simulation temps réel.
    await page.getByRole('button', { name: /Notifications \(\d+ non lues\)/i }).click()
    await page.getByRole('link', { name: 'Voir toutes les notifications' }).click()
    await expect(page).toHaveURL(/\/notifications$/)
    await page.getByRole('button', { name: 'Simuler une notification temps réel' }).click()
    const boutonToutLire = page.getByRole('button', { name: /Tout marquer comme lu/i })
    await expect(boutonToutLire).toBeEnabled()
    await boutonToutLire.click()
    await expect(page.getByRole('button', { name: 'Tout marquer comme lu (0)' })).toBeDisabled()

    // 4. Profil : mise à jour du téléphone et bascule d'une préférence.
    await menuPrincipal.getByRole('link', { name: 'Profil et préférences' }).click()
    await expect(page).toHaveURL(/\/profil$/)
    await expect(page.locator('#profil-tel')).toBeVisible()
    await page.locator('#profil-tel').fill('+212 6 11 22 33 44')
    await page.getByRole('button', { name: 'Enregistrer mon profil' }).click()
    await page.locator('#pref-notif-sla').click()

    sonde.verifierAucuneErreur()
  })

  test('garantit l’absence de débordement horizontal en desktop (1440px), tablette (768px) et mobile (375px)', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })
    const tailles = [
      { nom: 'desktop', width: 1440, height: 900 },
      { nom: 'tablette', width: 768, height: 1024 },
      { nom: 'mobile', width: 375, height: 812 },
    ]
    const liensMenu = [
      { libelle: 'Tableau de bord', url: /\/tableau-de-bord$/ },
      { libelle: 'Événements', url: /\/evenements$/ },
      { libelle: 'Tickets', url: /\/tickets$/ },
      { libelle: 'Utilisateurs', url: /\/utilisateurs$/ },
    ]

    for (const taille of tailles) {
      await page.setViewportSize({ width: taille.width, height: taille.height })

      for (const lien of liensMenu) {
        if (taille.width < 1024) {
          await page.getByRole('button', { name: /Basculer la barre latérale/i }).click()
          const tiroir = page.getByRole('dialog')
          await expect(tiroir).toBeVisible()
          await tiroir.getByRole('link', { name: lien.libelle }).click()
          await expect(tiroir).toBeHidden()
        } else {
          await menuPrincipal.getByRole('link', { name: lien.libelle }).click()
        }

        await expect(page).toHaveURL(lien.url)
        await expect(page.locator('h1').first()).toBeVisible()

        const debordement = await page.evaluate(() => {
          return document.documentElement.scrollWidth - window.innerWidth
        })
        expect(
          debordement,
          `Débordement horizontal détecté sur ${lien.libelle} en ${taille.nom} (${taille.width}px)`,
        ).toBeLessThanOrEqual(1)
      }
    }

    // Sur mobile 375px, vérifie aussi le profil et son DropdownMenu au-dessus du tiroir Sheet.
    await page.setViewportSize({ width: 375, height: 812 })
    await page.getByRole('button', { name: /Basculer la barre latérale/i }).click()
    const tiroir = page.getByRole('dialog')
    await expect(tiroir).toBeVisible()
    await tiroir.getByRole('button', { name: 'Menu du profil' }).click()
    await expect(page.getByRole('menuitem', { name: 'Mon profil' })).toBeVisible()
    await page.getByRole('menuitem', { name: 'Mon profil' }).click()
    await expect(page).toHaveURL(/\/profil$/)

    sonde.verifierAucuneErreur()
  })
})
