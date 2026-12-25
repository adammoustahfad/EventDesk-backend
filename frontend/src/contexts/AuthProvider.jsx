import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from './AuthContext'
import authService from '../services/authService'
import { useLangue } from '../hooks/useLangue'
import { useToast } from '../hooks/useToast'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { obtenirLibelleRole } from '../utils/constantes'
import { EVENEMENT_SESSION_EXPIREE } from '../utils/gestionJeton'

// Limite de sécurité pour window.setTimeout (environ 24 h en ms).
const DELAI_MAX_MINUTERIE_MS = 24 * 60 * 60 * 1000

/**
 * Fournit l'état d'authentification à toute l'application :
 *  - utilisateur connecté (ou null)
 *  - chargementInitial (vérification de la session au démarrage)
 *  - connexion, déconnexion et détection de l'expiration du JWT
 */
function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null)
  const [chargementInitial, setChargementInitial] = useState(true)
  const [sessionExpiree, setSessionExpiree] = useState(false)

  const toast = useToast()
  const { langue, t } = useLangue()
  // Garde une référence à l'utilisateur courant pour éviter d'afficher un toast
  // d'expiration si personne n'était connecté.
  const utilisateurRef = useRef(utilisateur)
  useEffect(() => {
    utilisateurRef.current = utilisateur
  }, [utilisateur])

  // 1. Au chargement de l'application : restaure la session si un JWT valide est présent.
  useEffect(() => {
    let composantActif = true

    async function initialiserSession() {
      // Un jeton présent mais expiré signale une session échue.
      if (authService.aUneSessionExpiree()) {
        authService.deconnecter()
        if (composantActif) {
          setSessionExpiree(true)
          setChargementInitial(false)
        }
        return
      }

      try {
        const utilisateurCourant = await authService.recupererUtilisateurConnecte()
        if (composantActif) {
          setUtilisateur(utilisateurCourant)
        }
      } catch {
        // En cas d'échec (ex. serveur inaccessible au démarrage), on repart déconnecté.
        if (composantActif) {
          setUtilisateur(null)
        }
      } finally {
        if (composantActif) {
          setChargementInitial(false)
        }
      }
    }

    initialiserSession()
    return () => {
      composantActif = false
    }
  }, [])

  // 2. Écoute l'événement d'expiration émis par l'intercepteur Axios (401) ou le mode démo.
  useEffect(() => {
    function gererExpirationSession() {
      const etaitConnecte = Boolean(utilisateurRef.current)
      authService.deconnecter()
      setUtilisateur(null)
      setSessionExpiree(true)

      if (etaitConnecte) {
        toast.avertissement(t('auth.sessionExpireeToast'))
      }
    }

    window.addEventListener(EVENEMENT_SESSION_EXPIREE, gererExpirationSession)
    return () => window.removeEventListener(EVENEMENT_SESSION_EXPIREE, gererExpirationSession)
  }, [toast, t])

  // 3. Surveille l'échéance du JWT tant que l'utilisateur est connecté
  //    (minuterie automatique + vérification lorsque l'onglet reprend le focus).
  useEffect(() => {
    if (!utilisateur) return undefined

    function verifierValiditeJeton() {
      if (authService.obtenirTempsRestantSession() <= 0) {
        window.dispatchEvent(new CustomEvent(EVENEMENT_SESSION_EXPIREE))
      }
    }

    const tempsRestant = authService.obtenirTempsRestantSession()
    if (tempsRestant <= 0) {
      verifierValiditeJeton()
      return undefined
    }

    const delai = Math.min(tempsRestant, DELAI_MAX_MINUTERIE_MS)
    const minuteur = window.setTimeout(verifierValiditeJeton, delai)
    window.addEventListener('focus', verifierValiditeJeton)

    return () => {
      window.clearTimeout(minuteur)
      window.removeEventListener('focus', verifierValiditeJeton)
    }
  }, [utilisateur])

  const connexion = useCallback(async (email, motDePasse, resterConnecte = false) => {
    const utilisateurConnecte = await authService.connecter(email, motDePasse, resterConnecte)
    setUtilisateur(utilisateurConnecte)
    setSessionExpiree(false)
    return utilisateurConnecte
  }, [])

  const deconnexion = useCallback(() => {
    authService.deconnecter()
    setUtilisateur(null)
    setSessionExpiree(false)
    toast.info(t('auth.deconnexionToast'))
  }, [toast, t])

  const effacerAlerteExpiration = useCallback(() => {
    setSessionExpiree(false)
  }, [])

  // Met à jour localement le profil de l'utilisateur connecté (ex. depuis la page /profil).
  const mettreAJourUtilisateurConnecte = useCallback((modifications) => {
    setUtilisateur((actuel) => {
      if (!actuel) return actuel
      const misAJour = { ...actuel, ...modifications }
      if (MODE_DEMONSTRATION) {
        authService.synchroniserUtilisateurDemo?.(misAJour)
      }
      return misAJour
    })
  }, [])

  // Réservé au mode démonstration : bascule sur un autre rôle fictif depuis le bandeau démo.
  const changerRoleDemonstration = useCallback(
    (nouveauRole) => {
      if (!MODE_DEMONSTRATION) return
      const nouvelUtilisateur = authService.changerRoleDemonstration(nouveauRole)
      if (nouvelUtilisateur) {
        setUtilisateur(nouvelUtilisateur)
        toast.info(t('commun.apercuActif', { role: obtenirLibelleRole(nouveauRole, langue) }))
      }
    },
    [toast, langue, t],
  )

  // Réservé au mode démonstration : simule une expiration de JWT pour tester la redirection.
  const simulerExpirationSession = useCallback(() => {
    if (!MODE_DEMONSTRATION) return
    authService.simulerExpirationSessionDemo()
  }, [])

  const valeur = useMemo(
    () => ({
      utilisateur,
      estConnecte: Boolean(utilisateur),
      chargementInitial,
      sessionExpiree,
      connexion,
      deconnexion,
      effacerAlerteExpiration,
      mettreAJourUtilisateurConnecte,
      changerRoleDemonstration,
      simulerExpirationSession,
    }),
    [
      utilisateur,
      chargementInitial,
      sessionExpiree,
      connexion,
      deconnexion,
      effacerAlerteExpiration,
      mettreAJourUtilisateurConnecte,
      changerRoleDemonstration,
      simulerExpirationSession,
    ],
  )

  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}

export default AuthProvider
