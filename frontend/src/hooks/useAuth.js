import { useContext } from 'react'
import { AuthContext } from '../contexts/AuthContext'

/**
 * Donne accès à l'utilisateur connecté et aux fonctions d'authentification :
 *   const { utilisateur, estConnecte, connexion, deconnexion } = useAuth()
 * Doit être utilisé à l'intérieur de AuthProvider.
 */
export function useAuth() {
  const contexte = useContext(AuthContext)
  if (!contexte) {
    throw new Error("useAuth doit être utilisé à l'intérieur de AuthProvider.")
  }
  return contexte
}
