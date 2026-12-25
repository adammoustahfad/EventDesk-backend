import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation } from './apiHelpers'
import {
  MOT_DE_PASSE_DEMO,
  UTILISATEURS_DEMO,
  trouverUtilisateurDemoParEmail,
} from './mock/utilisateursDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { ROLES } from '../utils/constantes'
import {
  calculerTempsRestantJeton,
  creerJetonDemonstration,
  decoderPayloadJwt,
  emettreExpirationSession,
  enregistrerJeton,
  enregistrerUtilisateurDemo,
  estJetonExpire,
  estStockeDansLocalStorage,
  lireJeton,
  lireUtilisateurDemo,
  supprimerJeton,
} from '../utils/gestionJeton'

/**
 * Service d'authentification centralisé (JWT + gestion de session).
 *
 * RÈGLE D'ARCHITECTURE :
 * - Mode démonstration (VITE_USE_MOCK_API=true) : simule l'authentification
 *   avec les 4 comptes fictifs, sans aucun appel réseau.
 * - Mode API (VITE_USE_MOCK_API=false) : appelle le backend Symfony / LexikJWT.
 *   Les deux modes ne sont JAMAIS mélangés silencieusement.
 *
 * ENDPOINTS SYMFONY ATTENDUS (à confirmer / aligner lors de la création du backend) :
 * - POST /login_check                   : connexion LexikJWT -> renvoie { token }
 * - GET  /me                            : profil utilisateur connecté (à créer côté Symfony)
 * - POST /mot-de-passe-oublie           : HYPOTHÉTIQUE (non fourni par LexikJWT)
 * - POST /reinitialisation-mot-de-passe : HYPOTHÉTIQUE (non fourni par LexikJWT)
 *
 * RÈGLE MÉTIER EVENTDESK (§3.1) :
 * Aucune inscription publique : la création de comptes est exclusivement réalisée
 * par l'Administrateur via POST /utilisateurs (src/services/userService.js).
 */

// Normalise le rôle renvoyé par Symfony (qui renvoie souvent un tableau "roles": ["ROLE_ADMIN", "ROLE_USER"]).
function extraireRolePrincipal(donneesUtilisateur) {
  if (donneesUtilisateur?.role) return donneesUtilisateur.role

  const roles = Array.isArray(donneesUtilisateur?.roles) ? donneesUtilisateur.roles : []
  const rolesConnus = Object.values(ROLES)
  return roles.find((role) => rolesConnus.includes(role)) ?? ROLES.CLIENT
}

// Transforme la réponse backend en un objet utilisateur cohérent pour tout le frontend.
function normaliserUtilisateur(donnees) {
  return {
    id: donnees.id ?? null,
    nom: donnees.nom || donnees.name || donnees.email || 'Utilisateur',
    email: donnees.email || donnees.username || '',
    role: extraireRolePrincipal(donnees),
    telephone: donnees.telephone ?? '',
    departement: donnees.departement ?? '',
  }
}

/**
 * Connecte un utilisateur avec son e-mail et son mot de passe.
 * Le mot de passe n'est JAMAIS stocké dans le navigateur.
 */
async function connecter(email, motDePasse, resterConnecte = false) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(450)

    const utilisateurDemo = trouverUtilisateurDemoParEmail(email)
    if (!utilisateurDemo || motDePasse !== MOT_DE_PASSE_DEMO) {
      throw new Error('Adresse e-mail ou mot de passe incorrect.')
    }

    const jetonDemo = creerJetonDemonstration(utilisateurDemo)
    enregistrerJeton(jetonDemo, resterConnecte)
    enregistrerUtilisateurDemo(utilisateurDemo, resterConnecte)
    return utilisateurDemo
  }

  // --- Mode API Symfony (LexikJWTAuthenticationBundle) ---
  try {
    const reponse = await api.post('/login_check', {
      email: email.trim(),
      password: motDePasse,
    })

    const jeton = reponse.data?.token
    if (!jeton) {
      throw new Error("La réponse du serveur ne contient pas de jeton d'authentification.")
    }

    enregistrerJeton(jeton, resterConnecte)

    // Si le backend renvoie déjà les informations de l'utilisateur, on les utilise ;
    // sinon on interroge l'endpoint /me (ou on lit le payload du JWT en dernier recours).
    if (reponse.data?.user) {
      return normaliserUtilisateur(reponse.data.user)
    }

    return await recupererUtilisateurConnecte()
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

/**
 * Récupère l'utilisateur correspondant au jeton JWT stocké.
 * Retourne null si aucun jeton valide n'est présent.
 */
async function recupererUtilisateurConnecte() {
  const jeton = lireJeton()
  if (!jeton || estJetonExpire(jeton)) {
    supprimerJeton()
    return null
  }

  if (MODE_DEMONSTRATION) {
    const utilisateurStocke = lireUtilisateurDemo()
    if (utilisateurStocke) return utilisateurStocke

    // Si seul le jeton démo existe, on retrouve l'utilisateur via son email dans le payload.
    const payload = decoderPayloadJwt(jeton)
    return payload?.username ? trouverUtilisateurDemoParEmail(payload.username) : null
  }

  // --- Mode API Symfony ---
  try {
    const reponse = await api.get('/me')
    return normaliserUtilisateur(reponse.data)
  } catch (erreur) {
    // Si le serveur répond 401, l'intercepteur Axios a déjà nettoyé la session.
    if (erreur.response?.status === 401) {
      return null
    }
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

/**
 * Déconnecte l'utilisateur en supprimant son jeton local.
 */
function deconnecter() {
  supprimerJeton()
}

/**
 * Retourne la durée restante (en ms) du jeton courant, ou 0 s'il est absent/expiré.
 */
function obtenirTempsRestantSession() {
  const jeton = lireJeton()
  return calculerTempsRestantJeton(jeton)
}

/**
 * Vérifie si un jeton existe mais est déjà expiré (utile au chargement de la page).
 */
function aUneSessionExpiree() {
  const jeton = lireJeton()
  return Boolean(jeton && estJetonExpire(jeton))
}

/**
 * Change le rôle actif en MODE DÉMONSTRATION uniquement (depuis le bandeau démo).
 */
function changerRoleDemonstration(nouveauRole) {
  if (!MODE_DEMONSTRATION) return null

  const utilisateurCible = UTILISATEURS_DEMO[nouveauRole]
  if (!utilisateurCible) return null

  // Conserve le choix sessionStorage vs localStorage déjà actif.
  const dansLocalStorage = estStockeDansLocalStorage()
  const jetonDemo = creerJetonDemonstration(utilisateurCible)
  enregistrerJeton(jetonDemo, dansLocalStorage)
  enregistrerUtilisateurDemo(utilisateurCible, dansLocalStorage)
  return utilisateurCible
}

function synchroniserUtilisateurDemo(utilisateur) {
  if (!MODE_DEMONSTRATION || !utilisateur) return
  const dansLocalStorage = estStockeDansLocalStorage()
  enregistrerUtilisateurDemo(utilisateur, dansLocalStorage)
}

/**
 * Simule l'expiration du jeton en MODE DÉMONSTRATION uniquement,
 * afin de tester le parcours complet d'expiration de session.
 */
function simulerExpirationSessionDemo() {
  if (!MODE_DEMONSTRATION) return
  supprimerJeton()
  emettreExpirationSession()
}

/**
 * Demande l'envoi d'un lien de réinitialisation de mot de passe.
 * Note : endpoint Symfony HYPOTHÉTIQUE (à créer côté backend).
 */
async function demanderReinitialisationMotDePasse(email) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(500)
    // En mode démo, on fournit un jeton fictif pour pouvoir tester l'écran suivant.
    return {
      message:
        'Si un compte est associé à cette adresse, un lien de réinitialisation vient de vous être envoyé.',
      jetonDemonstration: 'demo-reset-eventdesk-2026',
    }
  }

  try {
    const reponse = await api.post('/mot-de-passe-oublie', { email: email.trim() })
    return {
      message:
        reponse.data?.message ||
        'Si un compte est associé à cette adresse, un lien de réinitialisation vient de vous être envoyé.',
    }
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

/**
 * Enregistre un nouveau mot de passe à l'aide d'un jeton de réinitialisation.
 * Note : endpoint Symfony HYPOTHÉTIQUE (à créer côté backend).
 */
async function reinitialiserMotDePasse(jetonReinitialisation, nouveauMotDePasse) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(500)
    if (!jetonReinitialisation || jetonReinitialisation === 'invalide') {
      throw new Error('Ce lien de réinitialisation est invalide ou a expiré.')
    }
    return {
      message: 'Votre mot de passe a bien été mis à jour (simulation en mode démonstration).',
    }
  }

  try {
    const reponse = await api.post('/reinitialisation-mot-de-passe', {
      token: jetonReinitialisation,
      password: nouveauMotDePasse,
    })
    return {
      message: reponse.data?.message || 'Votre mot de passe a été réinitialisé avec succès.',
    }
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

const authService = {
  connecter,
  recupererUtilisateurConnecte,
  deconnecter,
  obtenirTempsRestantSession,
  aUneSessionExpiree,
  changerRoleDemonstration,
  synchroniserUtilisateurDemo,
  simulerExpirationSessionDemo,
  demanderReinitialisationMotDePasse,
  reinitialiserMotDePasse,
}

export default authService
