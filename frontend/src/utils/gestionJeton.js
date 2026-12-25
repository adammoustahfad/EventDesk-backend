/**
 * Gestion isolée du jeton JWT côté navigateur.
 *
 * IMPORTANT — STRATÉGIE DE STOCKAGE ET SÉCURITÉ :
 * Actuellement, le jeton renvoyé par LexikJWTAuthenticationBundle est stocké
 * dans sessionStorage (ou localStorage si l'utilisateur coche "Rester connecté").
 * Ce choix est simple à tester, mais reste exposé aux attaques XSS.
 *
 * Toute la logique de stockage est isolée dans ce fichier : le jour où Symfony
 * sera configuré pour déposer le JWT dans un cookie HttpOnly sécurisé,
 * il suffira d'adapter uniquement ce module et "services/api.js".
 */

const CLE_JETON = 'eventdesk-jwt'
const CLE_UTILISATEUR_DEMO = 'eventdesk-utilisateur-demo'

// Nom de l'événement personnalisé déclenché quand le jeton expire ou qu'une requête renvoie 401.
export const EVENEMENT_SESSION_EXPIREE = 'eventdesk:session-expiree'

/**
 * Enregistre le jeton JWT.
 * - resterConnecte = false : stockage dans sessionStorage (effacé à la fermeture du navigateur).
 * - resterConnecte = true  : stockage dans localStorage (conservé entre les sessions).
 */
export function enregistrerJeton(jeton, resterConnecte = false) {
  supprimerJeton()
  const stockage = resterConnecte ? localStorage : sessionStorage
  stockage.setItem(CLE_JETON, jeton)
}

/**
 * Lit le jeton JWT enregistré (en vérifiant d'abord sessionStorage puis localStorage).
 */
export function lireJeton() {
  return sessionStorage.getItem(CLE_JETON) || localStorage.getItem(CLE_JETON)
}

/**
 * Indique si la session actuelle est stockée dans localStorage ("Rester connecté").
 */
export function estStockeDansLocalStorage() {
  return Boolean(localStorage.getItem(CLE_JETON))
}

/**
 * Supprime complètement le jeton JWT (et les éventuelles données de session démo).
 */
export function supprimerJeton() {
  sessionStorage.removeItem(CLE_JETON)
  localStorage.removeItem(CLE_JETON)
  sessionStorage.removeItem(CLE_UTILISATEUR_DEMO)
  localStorage.removeItem(CLE_UTILISATEUR_DEMO)
}

/**
 * Enregistre l'utilisateur fictif en mode démonstration (uniquement pour VITE_USE_MOCK_API=true).
 * Ne stocke JAMAIS de mot de passe.
 */
export function enregistrerUtilisateurDemo(utilisateur, resterConnecte = false) {
  const stockage = resterConnecte ? localStorage : sessionStorage
  stockage.setItem(CLE_UTILISATEUR_DEMO, JSON.stringify(utilisateur))
}

/**
 * Lit l'utilisateur fictif en mode démonstration.
 */
export function lireUtilisateurDemo() {
  const brut =
    sessionStorage.getItem(CLE_UTILISATEUR_DEMO) || localStorage.getItem(CLE_UTILISATEUR_DEMO)
  if (!brut) return null

  try {
    return JSON.parse(brut)
  } catch {
    return null
  }
}

/**
 * Décode la partie "payload" (les données) d'un jeton JWT.
 * Attention : le décodage côté frontend ne vérifie PAS la signature cryptographique.
 * Seul le backend Symfony valide réellement un JWT.
 */
export function decoderPayloadJwt(jeton) {
  if (!jeton || typeof jeton !== 'string') return null

  const parties = jeton.split('.')
  if (parties.length !== 3) return null

  try {
    // Convertit le format Base64URL (utilisé par les JWT) en Base64 standard.
    const base64 = parties[1].replace(/-/g, '+').replace(/_/g, '/')
    const octets = atob(base64)
    const json = decodeURIComponent(
      Array.from(octets, (caractere) => `%${caractere.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

/**
 * Retourne le temps restant (en millisecondes) avant l'expiration du jeton.
 * Retourne 0 si le jeton est absent, mal formé ou déjà expiré.
 */
export function calculerTempsRestantJeton(jeton) {
  const payload = decoderPayloadJwt(jeton)
  if (!payload || typeof payload.exp !== 'number') return 0

  const dateExpirationMs = payload.exp * 1000
  return Math.max(0, dateExpirationMs - Date.now())
}

/**
 * Indique si le jeton JWT est absent ou expiré.
 */
export function estJetonExpire(jeton) {
  return calculerTempsRestantJeton(jeton) <= 0
}

/**
 * Crée un faux jeton au format JWT pour le MODE DÉMONSTRATION uniquement.
 * Cela permet de tester la lecture du payload et l'expiration de session
 * sans backend Symfony.
 */
export function creerJetonDemonstration(utilisateur, dureeEnSecondes = 3600) {
  const maintenant = Math.floor(Date.now() / 1000)

  const entete = { alg: 'HS256', typ: 'JWT', demo: true }
  const payload = {
    sub: String(utilisateur.id),
    username: utilisateur.email,
    roles: [utilisateur.role],
    iat: maintenant,
    exp: maintenant + dureeEnSecondes,
  }

  const encoderBase64Url = (objet) => {
    const json = JSON.stringify(objet)
    const octets = encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    )
    return btoa(octets).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }

  return `${encoderBase64Url(entete)}.${encoderBase64Url(payload)}.signature-demonstration`
}

/**
 * Prévient toute l'application que la session a expiré.
 * Écouté par AuthProvider pour déconnecter proprement l'utilisateur.
 */
export function emettreExpirationSession() {
  window.dispatchEvent(new CustomEvent(EVENEMENT_SESSION_EXPIREE))
}
