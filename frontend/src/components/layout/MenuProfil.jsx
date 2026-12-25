import { ChevronsUpDown, LogOut, Settings, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { obtenirLibelleRole } from '@/utils/constantes'
import { calculerInitiales } from '@/utils/formatTexte'

/**
 * Carte profil intégrée en pied de Sidebar avec menu déroulant :
 * affiche l'avatar, le nom, le rôle (badge sans point coloré), les raccourcis
 * profil/préférences et la déconnexion.
 */
function MenuProfil({ utilisateur, onDeconnexion, compact = false, onNaviguer }) {
  const { langue, estRtl, t } = useLangue()
  const initiales = calculerInitiales(utilisateur.nom)
  const libelleRole = obtenirLibelleRole(utilisateur.role, langue)

  const declencheur = (
    <button
      type="button"
      aria-label={t('navigation.menuProfilLabel')}
      className={cn(
        'flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-transparent p-2 text-start transition-colors hover:bg-sidebar-accent/80 hover:border-sidebar-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring cursor-pointer bg-transparent lg:min-h-0',
        compact && 'justify-center p-1.5',
      )}
    >
      <Avatar className="size-8 shrink-0 ring-1 ring-primary/20">
        <AvatarFallback className="bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-xs font-bold text-primary dark:text-indigo-300">
          {initiales}
        </AvatarFallback>
      </Avatar>

      {!compact && (
        <>
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-[13px] font-semibold text-foreground">
              {utilisateur.nom}
            </span>
            <span className="truncate text-[11px] font-medium text-muted-foreground">
              {libelleRole}
            </span>
          </span>
          <ChevronsUpDown
            className="size-3.5 shrink-0 text-muted-foreground/80"
            aria-hidden="true"
          />
        </>
      )}
    </button>
  )

  return (
    <DropdownMenu>
      {compact ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>{declencheur}</DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side={estRtl ? 'left' : 'right'}>
            {utilisateur.nom} · {libelleRole}
          </TooltipContent>
        </Tooltip>
      ) : (
        <DropdownMenuTrigger asChild>{declencheur}</DropdownMenuTrigger>
      )}

      <DropdownMenuContent
        side={compact ? (estRtl ? 'left' : 'right') : 'top'}
        align={compact ? 'end' : 'start'}
        sideOffset={8}
        className="w-64 shadow-[var(--shadow-popover)]"
      >
        <div className="flex flex-col gap-1 px-2.5 py-2">
          <span className="truncate text-sm font-semibold text-foreground">
            {utilisateur.nom}
          </span>
          <span className="truncate text-xs text-muted-foreground">{utilisateur.email}</span>
          <div className="pt-1">
            <Badge variant="default" className="text-[11px]">
              {libelleRole}
            </Badge>
          </div>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild onSelect={onNaviguer}>
            <Link to="/profil" className="no-underline text-popover-foreground">
              <User aria-hidden="true" />
              {t('navigation.monProfil')}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild onSelect={onNaviguer}>
            <Link to="/profil" className="no-underline text-popover-foreground">
              <Settings aria-hidden="true" />
              {t('navigation.preferences')}
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant="destructive" onSelect={onDeconnexion}>
          <LogOut aria-hidden="true" />
          {t('navigation.seDeconnecter')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default MenuProfil
