import { Suspense, lazy, useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import EcranChargement from '../components/common/EcranChargement'
import AuthLayout from '../layouts/AuthLayout'
import MainLayout from '../layouts/MainLayout'
import PageConnexion from '../pages/auth/PageConnexion'
import ProtectedRoute from './ProtectedRoute'
import PublicRoute from './PublicRoute'
import { useLangue } from '../hooks/useLangue'
import { ROLES_PAR_ROUTE } from '../utils/permissions'
import { demarrerChargementGlobal, terminerChargementGlobal } from '../utils/suiviChargement'

// Chargement différé (code-splitting) des pages publiques et métier afin d'alléger
// au maximum le bundle initial (notamment Recharts sur le tableau de bord).
const PageAccueil = lazy(() => import('../pages/PageAccueil'))
const PageMotDePasseOublie = lazy(() => import('../pages/auth/PageMotDePasseOublie'))
const PageReinitialisationMotDePasse = lazy(
  () => import('../pages/auth/PageReinitialisationMotDePasse'),
)
const PageAccesRefuse = lazy(() => import('../pages/PageAccesRefuse'))
const PageIntrouvable = lazy(() => import('../pages/PageIntrouvable'))
const PageTableauDeBord = lazy(() => import('../pages/dashboard/PageTableauDeBord'))
const PageEvenements = lazy(() => import('../pages/events/PageEvenements'))
const PageDetailEvenement = lazy(() => import('../pages/events/PageDetailEvenement'))
const PageTickets = lazy(() => import('../pages/tickets/PageTickets'))
const PageDetailTicket = lazy(() => import('../pages/tickets/PageDetailTicket'))
const PageParametresSla = lazy(() => import('../pages/settings/PageParametresSla'))
const PageUtilisateurs = lazy(() => import('../pages/users/PageUtilisateurs'))
const PageNotifications = lazy(() => import('../pages/notifications/PageNotifications'))
const PageProfil = lazy(() => import('../pages/profile/PageProfil'))

// Déclenche brièvement la barre de progression globale lors des transitions de routes,
// sans abonner AppRoutes aux ticks d'avancement de ChargementProvider.
function ObservateurTransitionRoute() {
  const { pathname } = useLocation()
  const premierAffichageRef = useRef(true)

  useEffect(() => {
    if (premierAffichageRef.current) {
      premierAffichageRef.current = false
      return undefined
    }

    let termine = false
    demarrerChargementGlobal()
    const minuteur = window.setTimeout(() => {
      termine = true
      terminerChargementGlobal()
    }, 180)

    return () => {
      window.clearTimeout(minuteur)
      if (!termine) {
        terminerChargementGlobal()
      }
    }
  }, [pathname])

  return null
}

// Repli Suspense qui synchronise le téléchargement des chunks React.lazy avec la barre haute.
function RepliChargementLazy({ message }) {
  useEffect(() => {
    demarrerChargementGlobal()
    return () => {
      terminerChargementGlobal()
    }
  }, [])

  return <EcranChargement message={message} />
}

/**
 * Déclare l'ensemble des routes publiques et protégées d'EventDesk.
 */
function AppRoutes() {
  const { t } = useLangue()

  return (
    <>
      <ObservateurTransitionRoute />
      <Suspense fallback={<RepliChargementLazy message={t('commun.chargementPage')} />}>
      <Routes>
        {/* Routes publiques (vitrine "/" + authentification, redirigées vers le rôle si déjà connecté) */}
        <Route element={<PublicRoute />}>
          <Route path="/" element={<PageAccueil />} />

          <Route element={<AuthLayout />}>
            <Route path="/connexion" element={<PageConnexion />} />
            <Route path="/mot-de-passe-oublie" element={<PageMotDePasseOublie />} />
            <Route
              path="/reinitialisation-mot-de-passe"
              element={<PageReinitialisationMotDePasse />}
            />
            <Route
              path="/reinitialisation-mot-de-passe/:jeton"
              element={<PageReinitialisationMotDePasse />}
            />
          </Route>
        </Route>

        {/* Routes protégées : nécessitent une session JWT active */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>

            <Route
              path="/tableau-de-bord"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/tableau-de-bord']}>
                  <PageTableauDeBord />
                </ProtectedRoute>
              }
            />

            <Route
              path="/evenements"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/evenements']}>
                  <PageEvenements />
                </ProtectedRoute>
              }
            />
            <Route
              path="/evenements/:id"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/evenements']}>
                  <PageDetailEvenement />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tickets"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/tickets']}>
                  <PageTickets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tickets/:id"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/tickets']}>
                  <PageDetailTicket />
                </ProtectedRoute>
              }
            />

            <Route
              path="/parametres"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/parametres']}>
                  <PageParametresSla />
                </ProtectedRoute>
              }
            />

            <Route
              path="/utilisateurs"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/utilisateurs']}>
                  <PageUtilisateurs />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notifications"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/notifications']}>
                  <PageNotifications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profil"
              element={
                <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/profil']}>
                  <PageProfil />
                </ProtectedRoute>
              }
            />

            <Route path="/acces-refuse" element={<PageAccesRefuse />} />

            <Route path="*" element={<PageIntrouvable />} />
          </Route>
        </Route>
      </Routes>
      </Suspense>
    </>
  )
}

export default AppRoutes
