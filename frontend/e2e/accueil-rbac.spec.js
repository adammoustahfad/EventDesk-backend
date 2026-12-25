import { expect, test } from '@playwright/test'
import { attacherSurveillanceQualite, connecterEnDemo } from './helpers/auth'

test.describe('Landing Page publique (/) et cloisonnement strict RBAC des 4 rôles', () => {
  test('affiche la vitrine publique sans auto-inscription (FR/AR RTL, responsive) et bloque /inscription', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)

    // 1. Accès visiteur non connecté à "/" -> Landing Page publique.
    await page.goto('/')
    await expect(page).toHaveURL(/\/$/)
    await expect(
      page.getByRole('heading', { level: 1, name: /Centralisez vos événements/i }),
    ).toBeVisible()
    await expect(page.getByLabel('Aperçu visuel de la plateforme EventDesk')).toBeVisible()
    await expect(page.locator('#fonctionnalites')).toBeVisible()
    await expect(page.locator('#workflow-sla')).toBeVisible()
    await expect(page.locator('#roles')).toBeVisible()

    // Aucune route ni lien d'auto-inscription publique ne doit exister sur "/".
    await expect(page.locator('a[href="/inscription"]')).toHaveCount(0)

    // Vérifie le footer dynamique (année courante, sans mention Projet 3IIR).
    const piedDePage = page.locator('footer')
    await expect(piedDePage).toContainText(`© ${new Date().getFullYear()} EventDesk`)
    await expect(piedDePage).not.toContainText(/Projet 3IIR/i)

    // 2. Basculement AR (RTL) et contrôle de débordement sur 1440px, 768px et 375px.
    await page.getByRole('button', { name: 'العربية' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    for (const taille of [
      { nom: 'desktop', width: 1440, height: 900 },
      { nom: 'tablette', width: 768, height: 1024 },
      { nom: 'mobile', width: 375, height: 812 },
    ]) {
      await page.setViewportSize({ width: taille.width, height: taille.height })
      const debordement = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(
        debordement,
        `Débordement horizontal détecté sur / en RTL (${taille.nom} ${taille.width}px)`,
      ).toBeLessThanOrEqual(1)
    }

    // Retour en desktop FR (LTR).
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('button', { name: 'Français' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    // 3. Tentative d'accès direct à /inscription -> redirigé vers /connexion, aucun formulaire d'inscription.
    await page.goto('/inscription')
    await expect(page).toHaveURL(/\/connexion$/)
    await expect(page.locator('a[href="/inscription"]')).toHaveCount(0)
    await expect(
      page.getByText(/Les accès sont créés par l'administrateur EventDesk/i),
    ).toBeVisible()

    sonde.verifierAucuneErreur()
  })

  test('bloque Organisateur, Technicien et Client sur /utilisateurs et /parametres', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)

    for (const cleRole of ['ORGANISATEUR', 'TECHNICIEN', 'CLIENT']) {
      await connecterEnDemo(page, cleRole)

      const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })
      await expect(menuPrincipal.getByRole('link', { name: 'Utilisateurs' })).toHaveCount(0)
      await expect(menuPrincipal.getByRole('link', { name: 'SLA et workflow' })).toHaveCount(0)

      // Vérifie également l'absence de raccourci /utilisateurs dans la palette Ctrl+K.
      await page.getByRole('button', { name: 'Ouvrir la palette de commandes' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expect(page.getByRole('option', { name: /Utilisateurs/i })).toHaveCount(0)
      await expect(page.getByRole('option', { name: /SLA et workflow/i })).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)

      // Accès direct par URL -> /acces-refuse immédiat.
      await page.goto('/utilisateurs')
      await expect(page).toHaveURL(/\/acces-refuse$/)
      await expect(page.getByRole('heading', { name: /Accès refusé/i })).toBeVisible()

      await page.goto('/parametres')
      await expect(page).toHaveURL(/\/acces-refuse$/)
      await expect(page.getByRole('heading', { name: /Accès refusé/i })).toBeVisible()

      // Déconnexion propre avant de tester le rôle suivant.
      await page.getByRole('button', { name: 'Menu du profil' }).click()
      await page.getByRole('menuitem', { name: 'Se déconnecter' }).click()
      await expect(page).toHaveURL(/\/connexion$/)
    }

    sonde.verifierAucuneErreur()
  })

  test('cloisonne strictement le Client (ses tickets uniquement, événements actifs en lecture seule, zéro note interne)', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'CLIENT')

    // 1. Sur /evenements : lecture seule, aucune action de création / modification / archivage.
    await expect(page).toHaveURL(/\/evenements$/)
    await expect(page.getByRole('button', { name: 'Nouvel événement' })).toHaveCount(0)

    // Accès direct à un événement archivé (/evenements/8) -> /acces-refuse.
    await page.goto('/evenements/8')
    await expect(page).toHaveURL(/\/acces-refuse$/)

    // 2. Sur /tickets : uniquement les tickets de Karim Alaoui (jamais TCK-2026-103 ni TCK-2026-105).
    await page.goto('/tickets')
    await expect(page.getByRole('heading', { level: 1, name: 'Mes tickets' })).toBeVisible()
    const tableauClient = page.locator('tbody')
    await expect(tableauClient.getByText('TCK-2026-101')).toBeVisible()
    await expect(page.getByText('TCK-2026-103')).toHaveCount(0)
    await expect(page.getByText('TCK-2026-105')).toHaveCount(0)

    // Accès direct au ticket d'un autre client (/tickets/103) -> /acces-refuse immédiat.
    await page.goto('/tickets/103')
    await expect(page).toHaveURL(/\/acces-refuse$/)

    // 3. Sur son propre ticket (/tickets/101) : zéro note interne (ni dans Commentaires ni dans Historique).
    await page.goto('/tickets/101')
    await expect(page.getByText('TCK-2026-101').first()).toBeVisible()
    await expect(page.getByText('Note interne — Équipe')).toHaveCount(0)
    await expect(page.getByText('Note interne (masquée au client)')).toHaveCount(0)
    await expect(page.getByText(/vidéoprojecteur de rechange/i)).toHaveCount(0)

    await page.getByRole('tab', { name: /Historique/i }).click()
    await expect(page.getByText(/Note interne ajoutée/i)).toHaveCount(0)

    sonde.verifierAucuneErreur()
  })

  test('cloisonne strictement le Technicien (tickets affectés uniquement et blocage de /evenements)', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'TECHNICIEN')

    // 1. Sur /tickets : uniquement les tickets affectés à Yassine Idrissi (101, 103, 107, 110).
    await expect(page).toHaveURL(/\/tickets$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Tickets affectés' })).toBeVisible()
    const tableauTech = page.locator('tbody')
    await expect(tableauTech.getByText('TCK-2026-101')).toBeVisible()
    await expect(tableauTech.getByText('TCK-2026-103')).toBeVisible()
    await expect(page.getByText('TCK-2026-102')).toHaveCount(0)
    await expect(page.getByText('TCK-2026-104')).toHaveCount(0)

    // 2. Accès direct à /evenements -> /acces-refuse.
    await page.goto('/evenements')
    await expect(page).toHaveURL(/\/acces-refuse$/)

    // 3. Accès direct à un ticket affecté à un autre technicien (/tickets/102) ou non affecté (/tickets/104) -> /acces-refuse.
    await page.goto('/tickets/102')
    await expect(page).toHaveURL(/\/acces-refuse$/)
    await page.goto('/tickets/104')
    await expect(page).toHaveURL(/\/acces-refuse$/)

    // 4. Accès à un ticket qui lui est affecté (/tickets/101) -> autorisé, avec notes internes accessibles.
    await page.goto('/tickets/101')
    await expect(page.getByText('TCK-2026-101').first()).toBeVisible()
    await expect(page.getByText('Note interne (masquée au client)')).toBeVisible()

    sonde.verifierAucuneErreur()
  })
})
