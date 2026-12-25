import { expect } from '@playwright/test'

/**
 * Identifiants des comptes de démonstration d'EventDesk (mode VITE_USE_MOCK_API=true).
 */
export const COMPTES_DEMO = {
  ADMIN: {
    email: 'admin@exemple.test',
    libelleRole: 'Administrateur',
    nom: 'Admin EventDesk',
    routeAccueil: '/tableau-de-bord',
  },
  ORGANISATEUR: {
    email: 'salma.bennani@exemple.test',
    libelleRole: 'Organisateur',
    nom: 'Salma Bennani',
    routeAccueil: '/tableau-de-bord',
  },
  TECHNICIEN: {
    email: 'yassine.idrissi@exemple.test',
    libelleRole: 'Technicien',
    nom: 'Yassine Idrissi',
    routeAccueil: '/tickets',
  },
  CLIENT: {
    email: 'karim.alaoui@exemple.test',
    libelleRole: 'Client / Participant',
    nom: 'Karim Alaoui',
    routeAccueil: '/evenements',
  },
}

/**
 * Attache une surveillance stricte sur la console navigateur, les exceptions
 * JavaScript non capturées et toutes les réponses HTTP 4xx/5xx.
 */
export function attacherSurveillanceQualite(page) {
  const erreursConsole = []
  const erreursPage = []
  const requetesEchouees = []

  page.on('console', (message) => {
    if (message.type() === 'error') {
      erreursConsole.push(message.text())
    }
  })

  page.on('pageerror', (erreur) => {
    erreursPage.push(erreur.message)
  })

  page.on('response', (reponse) => {
    if (reponse.status() >= 400) {
      requetesEchouees.push(`${reponse.status()} ${reponse.url()}`)
    }
  })

  return {
    verifierAucuneErreur() {
      expect(erreursConsole, 'Aucune erreur console ne doit être émise').toEqual([])
      expect(erreursPage, 'Aucune exception JS non gérée ne doit survenir').toEqual([])
      expect(requetesEchouees, 'Aucune requête réseau 4xx/5xx ne doit échouer').toEqual([])
    },
  }
}

/**
 * Connecte un compte de démonstration depuis la page /connexion.
 */
export async function connecterEnDemo(page, cleCompte = 'ADMIN') {
  const compte = COMPTES_DEMO[cleCompte]
  await page.goto('/connexion')
  await expect(page.getByRole('button', { name: 'Se connecter' })).toBeVisible()

  // Clique sur la carte du compte de démonstration pour pré-remplir les champs.
  await page.getByRole('button', { name: new RegExp(compte.email, 'i') }).click()
  await page.getByRole('button', { name: 'Se connecter' }).click()

  await expect(page).toHaveURL(new RegExp(`${compte.routeAccueil}$`))
  await expect(page.getByRole('navigation', { name: 'Menu principal' })).toBeVisible()
}

/**
 * Sélectionne une option dans un composant Radix Select identifié par son aria-label.
 */
export async function selectionnerOptionRadix(page, ariaLabelDeclencheur, libelleOption) {
  await page.getByRole('combobox', { name: ariaLabelDeclencheur }).click()
  await page.getByRole('option', { name: libelleOption, exact: true }).click()
}

/**
 * Bascule le rôle actif depuis le sélecteur « Aperçu du rôle » du bandeau de démonstration.
 */
export async function changerRoleApercu(page, libelleRole) {
  await selectionnerOptionRadix(page, 'Aperçu du rôle', libelleRole)
}
