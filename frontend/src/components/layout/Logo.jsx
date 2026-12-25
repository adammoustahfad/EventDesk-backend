import { Link } from 'react-router-dom'
import EventDeskLogo from '@/components/EventDeskLogo'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Lien cliquable d'en-tête reposant sur le composant autonome EventDeskLogo.
 * Lorsque `compact` vaut true (sidebar réduite), bascule sur `variant="icon"`.
 */
function Logo({ compact = false, onClick, className }) {
  const { t } = useLangue()

  return (
    <Link
      to="/"
      aria-label="EventDesk - Accueil"
      onClick={onClick}
      className={cn(
        'group inline-flex items-center rounded-lg no-underline outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        compact && 'justify-center',
        className,
      )}
    >
      <EventDeskLogo
        variant={compact ? 'icon' : 'full'}
        subtitle={t('commun.sousTitreMarque')}
        iconClassName="transition-transform duration-150 group-hover:scale-[1.04]"
      />
    </Link>
  )
}

export default Logo
