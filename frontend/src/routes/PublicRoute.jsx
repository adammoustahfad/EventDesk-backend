import { Navigate, Outlet } from 'react-router-dom'
import EcranChargement from '../components/common/EcranChargement'
import { useAuth } from '../hooks/useAuth'
import { useLangue } from '../hooks/useLangue'
import { recupererRouteAccueilPourRole } from '../utils/permissions'

/**
 * Enveloppe les pages publiques (vitrine "/", /connexion, /mot-de-passe-oublie...).
 * Conformément au cahier des charges, aucune route publique /inscription n'est exposée :
 * seul l'Administrateur crée et gère les comptes dans /utilisateurs.
 * Si l'utilisateur est déjà connecté, il est automatiquement redirigé vers
 * la page d'accueil correspondant à son rôle.
 */
function PublicRoute({ children }) {
  const { utilisateur, estConnecte, chargementInitial } = useAuth()
  const { t } = useLangue()

  if (chargementInitial) {
    return <EcranChargement message={t('commun.chargementApp')} />
  }

  if (estConnecte) {
    return <Navigate to={recupererRouteAccueilPourRole(utilisateur.role)} replace />
  }

  return children ?? <Outlet />
}

export default PublicRoute
