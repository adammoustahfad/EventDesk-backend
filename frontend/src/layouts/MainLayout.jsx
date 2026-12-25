import { useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BandeauDemonstration from '@/components/layout/BandeauDemonstration'
import BarreNavigationMobile from '@/components/layout/BarreNavigationMobile'
import Header from '@/components/layout/Header'
import PaletteCommandes from '@/components/layout/PaletteCommandes'
import Sidebar from '@/components/layout/Sidebar'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { MODE_DEMONSTRATION } from '@/utils/configuration'
import { recupererMenuPourRole } from '@/utils/navigation'

/**
 * Gabarit principal de l'application connectée :
 *  - sidebar rétractable à gauche (tiroir tactile sur mobile) avec profil intégré ;
 *  - bandeau démonstration + header compact translucide en haut ;
 *  - barre de navigation inférieure dédiée mobile (< 1024 px) ;
 *  - palette de commandes globale (Ctrl+K / Cmd+K).
 */
function MainLayout() {
  const { utilisateur, deconnexion, changerRoleDemonstration, simulerExpirationSession } = useAuth()
  const { langue } = useLangue()
  const emplacement = useLocation()

  const roleUtilisateur = utilisateur?.role ?? null
  const sectionsMenu = useMemo(
    () => (roleUtilisateur ? recupererMenuPourRole(roleUtilisateur, langue) : []),
    [roleUtilisateur, langue],
  )

  if (!utilisateur) return null

  return (
    <SidebarProvider>
      <div className="no-print contents">
        <Sidebar
          sections={sectionsMenu}
          utilisateur={utilisateur}
          onDeconnexion={deconnexion}
        />
      </div>

      <SidebarInset>
        <div className="no-print sticky top-0 z-30">
          {MODE_DEMONSTRATION && (
            <BandeauDemonstration
              role={utilisateur.role}
              onChangerRole={changerRoleDemonstration}
              onSimulerExpiration={simulerExpirationSession}
            />
          )}
          <Header />
        </div>

        <main className="flex-1 px-3.5 pt-5 pb-24 sm:px-6 sm:py-7 lg:px-10 lg:pb-16">
          <div key={emplacement.pathname} className="mx-auto w-full max-w-[1400px] transition-page">
            <Outlet />
          </div>
        </main>
      </SidebarInset>

      <BarreNavigationMobile role={utilisateur.role} />
      <PaletteCommandes />
    </SidebarProvider>
  )
}

export default MainLayout
