import { expect, test } from '@playwright/test'
import {
  attacherSurveillanceQualite,
  changerRoleApercu,
  COMPTES_DEMO,
  connecterEnDemo,
} from './helpers/auth'

test.describe('Navigation, authentification et contrôle des rôles', () => {
  test('valide le formulaire de connexion, gère les erreurs et affiche/masque le mot de passe', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await page.goto('/connexion')

    // Soumission à vide : les deux champs doivent afficher une erreur explicite.
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByText('Veuillez saisir votre adresse e-mail.')).toBeVisible()
    await expect(page.getByText('Veuillez saisir votre mot de passe.')).toBeVisible()

    // Bascule affichage/masquage du mot de passe.
    const champMdp = page.locator('#connexion-mot-de-passe')
    await expect(champMdp).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: /Afficher le mot de passe/i }).click()
    await expect(champMdp).toHaveAttribute('type', 'text')
    await page.getByRole('button', { name: /Masquer le mot de passe/i }).click()
    await expect(champMdp).toHaveAttribute('type', 'password')

    // Identifiants invalides : affichage d'une alerte globale.
    await page.locator('#connexion-email').fill('inconnu@eventdesk.test')
    await champMdp.fill('MauvaisMotDePasse!')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByRole('alert')).toBeVisible()

    sonde.verifierAucuneErreur()
  })

  test('navigue dans toutes les sections du menu latéral sans erreur console ni réseau', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })
    // Vérifie que l'entrée « Notifications » n'est plus dans le menu principal
    // (tout en restant accessible via son second emplacement dans le Header).
    await expect(menuPrincipal.getByRole('link', { name: /Notifications/i })).toHaveCount(0)

    // Vérifie la présence du nouveau logo SVG et du favicon EventDesk.
    await expect(page.locator('a[aria-label="EventDesk - Accueil"] svg').first()).toBeVisible()
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/favicon\.svg/)

    const sections = [
      {
        libelle: 'Tableau de bord',
        url: /\/tableau-de-bord$/,
        titreH1: 'Tableau de bord administrateur',
      },
      { libelle: 'Événements', url: /\/evenements$/, titreH1: 'Événements' },
      { libelle: 'Tickets', url: /\/tickets$/, titreH1: 'Gestion des tickets' },
      { libelle: 'Utilisateurs', url: /\/utilisateurs$/, titreH1: 'Gestion des utilisateurs' },
      {
        libelle: 'SLA et workflow',
        url: /\/parametres$/,
        titreH1: 'Paramètres SLA et workflow',
      },
      {
        libelle: 'Profil et préférences',
        url: /\/profil$/,
        titreH1: 'Profil et préférences',
      },
    ]

    for (const section of sections) {
      await menuPrincipal.getByRole('link', { name: section.libelle }).click()
      await expect(page).toHaveURL(section.url)
      await expect(page.getByRole('heading', { level: 1, name: section.titreH1 })).toBeVisible()
    }

    // Vérifie que la section Notifications du Header reste intacte et mène vers /notifications.
    await page.getByRole('button', { name: /Notifications \(\d+ non lues\)/i }).click()
    await page.getByRole('link', { name: 'Voir toutes les notifications' }).click()
    await expect(page).toHaveURL(/\/notifications$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Centre de notifications' }),
    ).toBeVisible()

    // Teste aussi le thème sombre/clair et la réduction de la sidebar.
    await page.getByRole('button', { name: 'Activer le thème sombre' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('button', { name: 'Activer le thème clair' }).click()
    await expect(page.locator('html')).not.toHaveClass(/dark/)

    // Teste la bascule de la sidebar depuis le bouton dédié dans la barre supérieure (Header)
    // et vérifie qu'aucun bouton de création redondant n'apparaît dans le Header.
    const boutonBasculeSidebar = page.locator('header').getByRole('button', {
      name: 'Basculer la barre latérale',
    })
    await expect(boutonBasculeSidebar).toBeVisible()
    await boutonBasculeSidebar.click()
    await expect(page.locator('aside[data-slot="sidebar"]')).toHaveAttribute(
      'data-collapsed',
      'true',
    )
    await boutonBasculeSidebar.click()
    await expect(page.locator('aside[data-slot="sidebar"]')).toHaveAttribute(
      'data-collapsed',
      'false',
    )
    await expect(
      page.locator('header').getByRole('link', { name: /Nouvel événement|Nouveau ticket/i }),
    ).toHaveCount(0)

    sonde.verifierAucuneErreur()
  })

  test('bascule les rôles via Aperçu du rôle, applique les droits RBAC et synchronise le profil', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    const menuPrincipal = page.getByRole('navigation', { name: 'Menu principal' })

    // 1. Vérification Admin -> notes internes visibles sur /tickets/101.
    await page.goto('/tickets/101')
    await expect(page.getByText('Note interne (masquée au client)')).toBeVisible()

    // 2. Passage au rôle Client / Participant.
    await changerRoleApercu(page, COMPTES_DEMO.CLIENT.libelleRole)
    await expect(menuPrincipal.getByRole('link', { name: 'Mes tickets' })).toBeVisible()
    await expect(menuPrincipal.getByRole('link', { name: 'Utilisateurs' })).toHaveCount(0)

    // Règle critique : les notes internes ne doivent jamais être visibles pour le client.
    await expect(page.getByText('Note interne (masquée au client)')).toHaveCount(0)
    await expect(page.getByText('Note interne — Équipe')).toHaveCount(0)

    // Un Client tentant d'accéder à /utilisateurs est redirigé vers /acces-refuse.
    await page.goto('/utilisateurs')
    await expect(page).toHaveURL(/\/acces-refuse$/)
    await expect(page.getByRole('heading', { name: /Accès refusé/i })).toBeVisible()

    // 3. Passage au rôle Technicien -> menu adapté ("Tickets affectés", pas "Événements").
    await changerRoleApercu(page, COMPTES_DEMO.TECHNICIEN.libelleRole)
    await expect(menuPrincipal.getByRole('link', { name: 'Tickets affectés' })).toBeVisible()
    await expect(menuPrincipal.getByRole('link', { name: 'Événements' })).toHaveCount(0)

    // 4. Passage sur /profil puis bascule vers Organisateur -> le formulaire doit refléter Salma Bennani.
    await menuPrincipal.getByRole('link', { name: 'Profil et préférences' }).click()
    await expect(page).toHaveURL(/\/profil$/)
    await expect(page.locator('#profil-nom')).toHaveValue(COMPTES_DEMO.TECHNICIEN.nom)

    await changerRoleApercu(page, COMPTES_DEMO.ORGANISATEUR.libelleRole)
    await expect(page.locator('#profil-email')).toHaveValue(COMPTES_DEMO.ORGANISATEUR.email)
    await expect(page.locator('#profil-nom')).toHaveValue(COMPTES_DEMO.ORGANISATEUR.nom)

    sonde.verifierAucuneErreur()
  })

  test('gère le bouton Simuler expiration puis la reconnexion et la déconnexion manuelle', async ({
    page,
  }) => {
    const sonde = attacherSurveillanceQualite(page)
    await connecterEnDemo(page, 'ADMIN')

    // Déclenche une expiration simulée du jeton JWT depuis le bandeau démo.
    await page.getByRole('button', { name: 'Simuler expiration' }).click()
    await expect(page).toHaveURL(/\/connexion$/)
    await expect(page.getByText(/Session expirée\./i)).toBeVisible()

    // Une route protégée reste inaccessible tant que l'utilisateur n'est pas reconnecté.
    await page.goto('/evenements')
    await expect(page).toHaveURL(/\/connexion$/)

    // Reconnexion propre puis déconnexion depuis le menu profil en bas de sidebar.
    await connecterEnDemo(page, 'ADMIN')
    await page.getByRole('button', { name: 'Menu du profil' }).click()
    await page.getByRole('menuitem', { name: 'Se déconnecter' }).click()
    await expect(page).toHaveURL(/\/connexion$/)

    sonde.verifierAucuneErreur()
  })
})
