import { Fragment } from 'react'
import { X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Sidebar as SidebarConteneur,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar'
import { useSidebar } from '@/components/ui/useSidebar'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import EventDeskLogo from '@/components/EventDeskLogo'
import MenuProfil from './MenuProfil'

function estCheminActif(pathname, chemin) {
  return pathname === chemin || pathname.startsWith(`${chemin}/`)
}

/**
 * Barre de navigation latérale EventDesk (style Linear / Stripe) :
 *  - pilotée exclusivement par le bouton de bascule de la barre supérieure (Header) + Ctrl+B ;
 *  - en-tête épuré avec logo SVG EventDesk (compact en mode replié sur desktop) ;
 *  - rubriques organisées avec indicateur actif latéral net et infobulles en mode icônes ;
 *  - tiroir tactile sur mobile/tablette (< 1024 px) avec bouton de fermeture dédié ;
 *  - profil utilisateur intégré en pied de sidebar.
 */
function Sidebar({ sections, utilisateur, onDeconnexion }) {
  const { pathname } = useLocation()
  const { t } = useLangue()
  const { reduite, ouverteMobile, fermerMobile } = useSidebar()

  // En tiroir mobile, les libellés complets restent toujours affichés.
  const modeCompact = reduite && !ouverteMobile

  return (
    <SidebarConteneur>
      <SidebarHeader className={cn(modeCompact && 'justify-center px-2')}>
        <Link
          to="/"
          aria-label="EventDesk - Accueil"
          onClick={fermerMobile}
          className={cn(
            'group inline-flex items-center rounded-lg no-underline outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
            modeCompact && 'justify-center',
          )}
        >
          <EventDeskLogo
            variant={modeCompact ? 'icon' : 'full'}
            subtitle={t('commun.sousTitreMarque')}
            iconClassName="transition-transform duration-150 group-hover:scale-[1.04]"
          />
        </Link>

        {/* Bouton fermer tactile uniquement dans le tiroir mobile/tablette */}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('navigation.fermerMenu')}
          onClick={fermerMobile}
          className="size-9 text-muted-foreground hover:text-foreground lg:hidden"
        >
          <X className="size-4" />
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <nav aria-label={t('navigation.menuPrincipalLabel')} className="flex flex-col gap-3">
          {sections.map((section, indexSection) => (
            <Fragment key={section.titre}>
              {indexSection > 0 && (
                <SidebarSeparator className={cn(!modeCompact && 'opacity-70')} />
              )}

              <SidebarGroup>
                <SidebarGroupLabel>{section.titre}</SidebarGroupLabel>

                <SidebarMenu>
                  {section.elements.map((element) => {
                    const Icone = element.icone
                    const actif = estCheminActif(pathname, element.chemin)

                    return (
                      <SidebarMenuItem key={element.chemin + element.libelle}>
                        <SidebarMenuButton
                          asChild
                          isActive={actif}
                          tooltip={element.libelle}
                          className="min-h-10.5 lg:min-h-9"
                        >
                          <Link
                            to={element.chemin}
                            aria-current={actif ? 'page' : undefined}
                            onClick={fermerMobile}
                          >
                            <Icone aria-hidden="true" />
                            {!modeCompact && (
                              <span className="flex-1 truncate">{element.libelle}</span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroup>
            </Fragment>
          ))}
        </nav>
      </SidebarContent>

      {/* Pied de sidebar : profil utilisateur intégré */}
      <SidebarFooter className="space-y-1.5">
        {utilisateur && (
          <MenuProfil
            utilisateur={utilisateur}
            onDeconnexion={onDeconnexion}
            compact={modeCompact}
            onNaviguer={fermerMobile}
          />
        )}
      </SidebarFooter>
    </SidebarConteneur>
  )
}

export default Sidebar
