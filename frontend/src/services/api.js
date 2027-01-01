import axios from 'axios'
import { URL_API } from '../utils/configuration'
import {
  emettreExpirationSession,
  estJetonExpire,
  lireJeton,
  supprimerJeton,
} from '../utils/gestionJeton'
import { demarrerChargementGlobal, terminerChargementGlobal } from '../utils/suiviChargement'

/**
 * Instance Axios centralisée pour toutes les requêtes vers l'API REST Symfony.
 *
 * Responsabilités :
 *  1. Définir l'URL de base (VITE_API_URL) et les en-têtes JSON.
 *  2. Ajouter automatiquement le jeton JWT (Authorization: Bearer ...) sur les requêtes.
 *  3. Détecter les réponses 401 (jeton expiré/invalide) et prévenir l'application
 *     sans provoquer de boucle de redirection.
 *  4. Transformer les erreurs techniques (réseau, timeout, API Platform) en
 *     messages clairs en français.
 *
 * Note pour une évolution vers les cookies HttpOnly :
 * Si Symfony envoie le JWT dans un cookie HttpOnly, activer "withCredentials: true"
 * ci-dessous et retirer l'ajout manuel de l'en-tête Authorization.
 */

// Routes publiques d'authentification : une erreur 401 sur ces routes signifie
// "identifiants incorrects" et NON "session expirée".
const ROUTES_AUTH_PUBLIQUES = [
  '/login_check',
  '/login',
  '/mot-de-passe-oublie',
  '/reinitialisation-mot-de-passe',
]

// Drapeau anti-doublon : si plusieurs requêtes échouent en 401 au même instant,
// on ne déclenche la déconnexion qu'une seule fois.
let expirationEnCours = false

const api = axios.create({
  baseURL: URL_API,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    // Accepte les réponses JSON standard ainsi que JSON-LD (API Platform).
    Accept: 'application/ld+json, application/json',
  },
})

function estRouteAuthPublique(url = '') {
  return ROUTES_AUTH_PUBLIQUES.some((route) => url.includes(route))
}

function declencherExpirationSessionUnique() {
  if (expirationEnCours) return

  expirationEnCours = true
  supprimerJeton()
  emettreExpirationSession()

  // Réinitialise le drapeau après un court délai pour les futures connexions.
  window.setTimeout(() => {
    expirationEnCours = false
  }, 1500)
}

/**
 * Extrait un message d'erreur lisible en français à partir d'une erreur Axios
 * (compatible avec les réponses JSON de Symfony / API Platform / LexikJWT).
 */
export function extraireMessageErreurApi(erreur) {
  if (!erreur) return 'Une erreur inattendue est survenue.'

  // Erreur réseau : serveur inaccessible, coupure Internet ou problème CORS.
  if (!erreur.response) {
    if (erreur.code === 'ECONNABORTED') {
      return 'Le serveur met trop de temps à répondre. Veuillez réessayer.'
    }
    return 'Impossible de contacter le serveur EventDesk. Vérifiez votre connexion.'
  }

  const { status, data } = erreur.response

  // API Platform renvoie souvent "hydra:description", "description", "detail" ou "violations[0].message" ; LexikJWT renvoie "message".
  const messageServeur =
    data?.['hydra:description'] ||
    data?.detail ||
    data?.description ||
    data?.violations?.[0]?.message ||
    data?.message

  if (status === 401) {
    return messageServeur || 'Authentification requise ou session expirée.'
  }
  if (status === 403) {
    return messageServeur || "Vous n'avez pas les droits nécessaires pour effectuer cette action."
  }
  if (status === 404) {
    return messageServeur || 'La ressource demandée est introuvable.'
  }
  if (status === 409) {
    return messageServeur || 'Un compte existe déjà avec cette adresse e-mail.'
  }
  if (status === 422 || status === 400) {
    return messageServeur || 'Les données envoyées ne sont pas valides.'
  }
  if (status >= 500) {
    return 'Une erreur interne est survenue sur le serveur. Veuillez réessayer plus tard.'
  }

  return messageServeur || 'Une erreur est survenue lors de la communication avec le serveur.'
}

// ---------------------------------------------------------------------------
// Intercepteur de REQUÊTE : ajoute le JWT si disponible et démarre la progression
// ---------------------------------------------------------------------------
api.interceptors.request.use(
  (config) => {
    if (!estRouteAuthPublique(config.url)) {
      const jeton = lireJeton()
      if (jeton) {
        // Si le jeton est déjà expiré localement, on évite un aller-retour inutile
        // et on déclenche immédiatement la fin de session.
        if (estJetonExpire(jeton)) {
          declencherExpirationSessionUnique()
          return Promise.reject(new Error('Votre session a expiré. Veuillez vous reconnecter.'))
        }

        config.headers.Authorization = `Bearer ${jeton}`
      }
    }

    // API Platform 5 impose "application/merge-patch+json" pour PATCH et
    // "application/ld+json" pour POST/PUT (hors /login_check qui attend application/json).
    const methode = (config.method || '').toLowerCase()
    if (methode === 'patch') {
      config.headers['Content-Type'] = 'application/merge-patch+json'
    } else if ((methode === 'post' || methode === 'put') && !estRouteAuthPublique(config.url)) {
      config.headers['Content-Type'] = 'application/ld+json'
    }

    if (!config._suiviChargement) {
      config._suiviChargement = true
      demarrerChargementGlobal()
    }
    return config
  },
  (erreur) => {
    if (erreur?.config?._suiviChargement) {
      erreur.config._suiviChargement = false
      terminerChargementGlobal()
    }
    return Promise.reject(erreur)
  },
)

// ---------------------------------------------------------------------------
// Intercepteur de RÉPONSE : termine la progression, gère les 401 et les erreurs
// ---------------------------------------------------------------------------
api.interceptors.response.use(
  (reponse) => {
    if (reponse?.config?._suiviChargement) {
      reponse.config._suiviChargement = false
      terminerChargementGlobal()
    }
    return reponse
  },
  (erreur) => {
    if (erreur?.config?._suiviChargement) {
      erreur.config._suiviChargement = false
      terminerChargementGlobal()
    }

    const statut = erreur.response?.status
    const urlRequete = erreur.config?.url ?? ''

    // En cas de 401 sur une route protégée, la session n'est plus valide.
    // On n'invente pas de rafraîchissement automatique (non fourni par défaut par LexikJWT).
    if (statut === 401 && !estRouteAuthPublique(urlRequete)) {
      declencherExpirationSessionUnique()
    }

    // Attache un message lisible directement sur l'erreur pour simplifier les composants.
    erreur.messageUtilisateur = extraireMessageErreurApi(erreur)
    return Promise.reject(erreur)
  },
)

export default api
