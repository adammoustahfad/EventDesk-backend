import { Navigate, Outlet, useLocation } from 'react-router-dom'
import EcranChargement from '../components/common/EcranChargement'
import { useAuth } from '../hooks/useAuth'
import { useLangue } from '../hooks/useLangue'
import { verifierAutorisation } from '../utils/permissions'

/**
 * Protège une route ou un groupe de routes selon l'authentification et le rôle.
 *
 * Comportement :
 *  1. Pendant la vérification initiale du JWT : affiche un écran de chargement.
 *  2. Si l'utilisateur n'est pas connecté : redirige vers /connexion en mémorisant
 *     la page demandée (pour y revenir automatiquement après connexion).
 *  3. Si des rôles précis sont exigés et que le rôle connecté ne correspond pas :
 *     redirige vers /acces-refuse.
 *
 * Rappel : ce composant améliore l'expérience utilisateur, mais la vraie sécurité
 * est assurée par le backend Symfony sur chaque endpoint de l'API.
 */
function ProtectedRoute({ rolesAutorises, children }) {
  const { utilisateur, estConnecte, chargementInitial } = useAuth()
  const { t } = useLangue()
  const emplacement = useLocation()

  if (chargementInitial) {
    return <EcranChargement message={t('commun.verificationSession')} />
  }

  if (!estConnecte) {
    const cheminOrigine = `${emplacement.pathname}${emplacement.search}`
    return <Navigate to="/connexion" replace state={{ origine: cheminOrigine }} />
  }

  if (!verifierAutorisation(utilisateur, rolesAutorises)) {
    return <Navigate to="/acces-refuse" replace state={{ cheminRefuse: emplacement.pathname }} />
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
