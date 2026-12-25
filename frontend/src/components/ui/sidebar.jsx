import { useEffect, useMemo, useState } from 'react'
import { Menu, PanelLeft } from 'lucide-react'
import { Slot } from 'radix-ui'
import { useLangue } from '@/hooks/useLangue'
import { useStockageLocal } from '@/hooks/useStockageLocal'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Separator } from './separator'
import { Sheet, SheetContent, SheetTitle } from './sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'
import { SidebarContext } from './sidebarContext'
import { useSidebar } from './useSidebar'

/**
 * Système de barre latérale rétractable EventDesk inspiré de Linear / Stripe :
 *  - Ordinateur (>= 1024px) : rail latéral fixe (256px) repliable en rail d'icônes (72px)
 *    depuis le bouton dédié de la barre supérieure ou via Ctrl+B / Cmd+B.
 *  - Tablette / mobile (< 1024px) : tiroir latéral Sheet accessible avec bouton burger.
 */
export function SidebarProvider({
  cleStockage = 'eventdesk-sidebar-reduite',
  className,
  children,
}) {
  const [reduite, setReduite] = useStockageLocal(cleStockage, false)
  const [ouverteMobile, setOuverteMobile] = useState(false)

  // Raccourci clavier Ctrl+B / Cmd+B pour replier/déplier sur desktop ou ouvrir le tiroir mobile.
  useEffect(() => {
    function gererRaccourci(evenement) {
      if ((evenement.metaKey || evenement.ctrlKey) && evenement.key.toLowerCase() === 'b') {
        const cible = evenement.target
        const estChampEdition =
          cible instanceof HTMLElement &&
          (cible.tagName === 'INPUT' ||
            cible.tagName === 'TEXTAREA' ||
            cible.tagName === 'SELECT' ||
            cible.isContentEditable)

        if (estChampEdition) return

        evenement.preventDefault()
        if (window.innerWidth < 1024) {
          setOuverteMobile((etat) => !etat)
        } else {
          setReduite((etat) => !etat)
        }
      }
    }

    window.addEventListener('keydown', gererRaccourci)
    return () => window.removeEventListener('keydown', gererRaccourci)
  }, [setReduite])

  const valeur = useMemo(
    () => ({
      reduite,
      setReduite,
      basculerReduction: () => setReduite((etat) => !etat),
      ouverteMobile,
      setOuverteMobile,
      fermerMobile: () => setOuverteMobile(false),
    }),
    [reduite, setReduite, ouverteMobile],
  )

  return (
    <SidebarContext.Provider value={valeur}>
      <TooltipProvider delayDuration={180}>
        <div
          data-slot="sidebar-wrapper"
          data-collapsed={reduite ? 'true' : 'false'}
          className={cn('flex min-h-screen w-full bg-background text-foreground', className)}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  )
}

export function Sidebar({ className, children }) {
  const { reduite, ouverteMobile, setOuverteMobile } = useSidebar()
  const { estRtl, t } = useLangue()
  const libelleNavigation = t('navigation.navigationPrincipale')

  return (
    <>
      {/* Version ordinateur (repliable 256px <-> 72px, bascule à droite automatiquement en RTL) */}
      <aside
        aria-label={libelleNavigation}
        data-slot="sidebar"
        data-collapsed={reduite ? 'true' : 'false'}
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:start-0 lg:z-40 border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out',
          reduite ? 'lg:w-[4.5rem]' : 'lg:w-64',
          className,
        )}
      >
        {children}
      </aside>

      {/* Version tablette / mobile (tiroir Sheet accessible, côté droit en RTL) */}
      <Sheet open={ouverteMobile} onOpenChange={setOuverteMobile}>
        <SheetContent
          side={estRtl ? 'right' : 'left'}
          showClose={false}
          className="w-72 p-0 bg-sidebar text-sidebar-foreground border-sidebar-border"
        >
          <SheetTitle className="sr-only">{libelleNavigation}</SheetTitle>
          <div className="flex h-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    </>
  )
}

export function SidebarInset({ className, children }) {
  const { reduite } = useSidebar()

  return (
    <div
      data-slot="sidebar-inset"
      className={cn(
        'flex min-h-screen min-w-0 flex-1 flex-col bg-background transition-[margin] duration-200 ease-in-out',
        reduite ? 'lg:ms-[4.5rem]' : 'lg:ms-64',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function SidebarHeader({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-header"
      className={cn(
        'flex h-15 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-4',
        className,
      )}
      {...props}
    />
  )
}

export function SidebarContent({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-content"
      className={cn('flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-4', className)}
      {...props}
    />
  )
}

export function SidebarFooter({ className, ...props }) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn('shrink-0 border-t border-sidebar-border p-3', className)}
      {...props}
    />
  )
}

export function SidebarGroup({ className, ...props }) {
  return <div data-slot="sidebar-group" className={cn('flex flex-col gap-0.5', className)} {...props} />
}

export function SidebarGroupLabel({ className, ...props }) {
  const { reduite, ouverteMobile } = useSidebar()
  if (reduite && !ouverteMobile) return null

  return (
    <div
      data-slot="sidebar-group-label"
      className={cn(
        'px-3 pb-1.5 text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground/80 uppercase select-none',
        className,
      )}
      {...props}
    />
  )
}

export function SidebarSeparator({ className, ...props }) {
  return (
    <Separator
      data-slot="sidebar-separator"
      className={cn('my-1 bg-sidebar-border', className)}
      {...props}
    />
  )
}

export function SidebarMenu({ className, ...props }) {
  return (
    <ul
      data-slot="sidebar-menu"
      className={cn('flex flex-col gap-0.5 list-none m-0 p-0', className)}
      {...props}
    />
  )
}

export function SidebarMenuItem({ className, ...props }) {
  return <li data-slot="sidebar-menu-item" className={cn('relative', className)} {...props} />
}

export function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  children,
  ...props
}) {
  const { reduite, ouverteMobile } = useSidebar()
  const { estRtl } = useLangue()
  const modeCompact = reduite && !ouverteMobile
  const Comp = asChild ? Slot.Root : 'button'

  const bouton = (
    <Comp
      data-slot="sidebar-menu-button"
      data-active={isActive ? 'true' : 'false'}
      className={cn(
        'relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring [&_svg]:size-[17px] [&_svg]:shrink-0 [&_svg]:stroke-[1.85] cursor-pointer no-underline',
        isActive
          ? 'bg-primary/10 text-primary font-semibold dark:bg-indigo-500/18 dark:text-indigo-300 before:content-[""] before:absolute before:start-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-e-full before:bg-primary'
          : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-foreground',
        modeCompact && 'justify-center px-0 before:start-0.5',
        className,
      )}
      {...props}
    >
      {children}
    </Comp>
  )

  if (!tooltip || !modeCompact) return bouton

  return (
    <Tooltip>
      <TooltipTrigger asChild>{bouton}</TooltipTrigger>
      <TooltipContent side={estRtl ? 'left' : 'right'}>{tooltip}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Bouton de bascule de la barre latérale placé au début de la barre de navigation supérieure :
 *  - Mobile / tablette (< 1024 px) : icône burger (Menu) ouvrant/fermant le tiroir latéral.
 *  - Ordinateur (>= 1024 px) : icône PanelLeft repliant/dépliant la sidebar (+ Ctrl+B).
 */
export function SidebarTrigger({ className, ...props }) {
  const { reduite, basculerReduction, ouverteMobile, setOuverteMobile } = useSidebar()
  const { t } = useLangue()

  function gererClic() {
    if (window.innerWidth < 1024) {
      setOuverteMobile((etat) => !etat)
    } else {
      basculerReduction()
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('navigation.basculerBarreLaterale')}
          aria-expanded={ouverteMobile}
          data-collapsed={reduite ? 'true' : 'false'}
          className={cn(
            'size-9 shrink-0 rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary focus-visible:border-primary/50 focus-visible:bg-primary/10 focus-visible:text-primary dark:hover:border-primary/40 dark:hover:bg-primary/15 dark:hover:text-indigo-300 lg:size-8',
            reduite && 'lg:border-primary/25 lg:bg-primary/10 lg:text-primary dark:lg:text-indigo-300',
            className,
          )}
          onClick={gererClic}
          {...props}
        >
          {/* Burger sous 1024 px, icône panneau latéral sur desktop (inversée en RTL) */}
          <Menu className="size-[19px] lg:hidden" aria-hidden="true" />
          <PanelLeft className="hidden size-4 lg:block rtl:rotate-180" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t('navigation.basculerMenuRaccourci')}</TooltipContent>
    </Tooltip>
  )
}
