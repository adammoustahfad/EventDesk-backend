import { Fragment, useState } from 'react'
import { Command, Search, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useLangue } from '@/hooks/useLangue'
import { construireFilAriane } from '@/utils/navigation'
import BarreRecherche from './BarreRecherche'
import BoutonLangue from './BoutonLangue'
import BoutonTheme from './BoutonTheme'
import MenuNotifications from './MenuNotifications'
import { EVENEMENT_OUVRIR_PALETTE } from './PaletteCommandes'

/**
 * En-tête compact et responsive :
 *  - Sur mobile (< md) : menu burger, titre de vue clair, bouton loupe dépliant
 *    une barre de recherche dédiée, sélecteur FR/EN/AR, thème et notifications.
 *  - Sur tablette / desktop (>= md) : fil d'Ariane complet, recherche inline,
 *    palette Ctrl+K, sélecteur FR/EN/AR, thème et notifications (les boutons de création
 *    principaux restent exclusivement dans chaque EnTetePage pour éviter tout doublon).
 */
function Header() {
  const { pathname } = useLocation()
  const { langue, t } = useLangue()
  const [rechercheMobileOuverte, setRechercheMobileOuverte] = useState(false)

  const etapesFilAriane = construireFilAriane(pathname, langue)
  const titreCourant = etapesFilAriane[etapesFilAriane.length - 1]?.libelle ?? t('commun.eventdesk')

  return (
    <header className="shrink-0 border-b border-border/80 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:h-15 sm:gap-3 sm:px-6 lg:px-8">
        {/* Bouton de bascule sidebar (PanelLeft sur desktop, burger sous 1024 px) + titre / fil d'Ariane */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5 md:flex-initial">
          <SidebarTrigger />

          <Separator orientation="vertical" className="hidden h-5 md:block" />

          {/* Titre concis affiché sur mobile pour une hiérarchie claire */}
          <span className="truncate text-sm font-bold tracking-tight text-foreground md:hidden">
            {titreCourant}
          </span>

          {/* Fil d'Ariane + titre sur tablette / desktop */}
          <div className="hidden min-w-0 flex-col justify-center md:flex">
            <Breadcrumb>
              <BreadcrumbList className="flex-nowrap text-[11px] leading-none">
                <BreadcrumbItem className="shrink-0">
                  <BreadcrumbLink asChild>
                    <Link
                      to="/"
                      className="no-underline text-muted-foreground/80 hover:text-foreground"
                    >
                      {t('commun.eventdesk')}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>

                {etapesFilAriane.slice(0, -1).map((etape) => (
                  <Fragment key={etape.libelle}>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem className="min-w-0">
                      {etape.chemin ? (
                        <BreadcrumbLink asChild>
                          <Link
                            to={etape.chemin}
                            className="truncate no-underline text-muted-foreground/80 hover:text-foreground"
                          >
                            {etape.libelle}
                          </Link>
                        </BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage className="truncate font-normal text-muted-foreground">
                          {etape.libelle}
                        </BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>

            <span className="mt-0.5 truncate text-[13.5px] font-semibold tracking-tight text-foreground leading-tight">
              {titreCourant}
            </span>
          </div>
        </div>

        {/* Recherche + palette commandes + FR/EN/AR + thème + notifications + CTA */}
        <div className="ms-auto flex shrink-0 items-center justify-end gap-1 sm:gap-2">
          {/* Recherche inline dès md (768 px+) */}
          <div className="hidden md:block">
            <BarreRecherche />
          </div>

          {/* Déclencheur de recherche mobile (< md) pour éviter d'écraser l'en-tête sur 375 px */}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={t('navigation.rechercherTicketLabel')}
            aria-expanded={rechercheMobileOuverte}
            onClick={() => setRechercheMobileOuverte((etat) => !etat)}
            className="size-9 shrink-0 text-muted-foreground hover:text-foreground md:hidden"
          >
            {rechercheMobileOuverte ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Search className="size-4" aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            title={t('commun.palette.boutonTitre')}
            aria-label={t('commun.palette.boutonLabel')}
            onClick={() => window.dispatchEvent(new CustomEvent(EVENEMENT_OUVRIR_PALETTE))}
            className="hidden h-8.5 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground xl:inline-flex"
          >
            <Command className="size-3.5" aria-hidden="true" />
            <kbd className="font-mono text-[10px]">Ctrl K</kbd>
          </Button>

          <BoutonLangue />
          <BoutonTheme />
          <MenuNotifications />
        </div>
      </div>

      {/* Barre de recherche mobile dépliable dédiée (< md) */}
      {rechercheMobileOuverte && (
        <div className="anim-apparition-rapide border-t border-border/70 bg-background/95 px-3 py-2.5 md:hidden">
          <BarreRecherche
            className="w-full"
            autoFocus
            onRechercheValidee={() => setRechercheMobileOuverte(false)}
          />
        </div>
      )}
    </header>
  )
}

export default Header
