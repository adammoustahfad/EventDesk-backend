import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import {
  recupererActionRapideHeader,
  recupererNavigationMobilePourRole,
} from '@/utils/navigation'

function estCheminActif(pathname, chemin) {
  return pathname === chemin || pathname.startsWith(`${chemin}/`)
}

/**
 * Barre de navigation inférieure dédiée au mobile (< 1024 px).
 * Offre un accès au pouce aux sections clés du rôle connecté ainsi qu'un bouton
 * d'action rapide contextuel, sans jamais apparaître sur desktop ni à l'impression.
 */
function BarreNavigationMobile({ role }) {
  const { pathname } = useLocation()
  const { langue } = useLangue()

  const onglets = recupererNavigationMobilePourRole(role, langue)
  // Évite un bouton de création redondant sur les pages Événements et Tickets
  // qui disposent déjà de leur bouton d'action principal dans EnTetePage.
  const estSurPageAvecActionPrincipale =
    pathname === '/evenements' || pathname === '/tickets'
  const actionRapide = estSurPageAvecActionPrincipale
    ? null
    : recupererActionRapideHeader(pathname, role, langue)

  if (onglets.length === 0) return null

  return (
    <nav
      aria-label={langue === 'en' ? 'Mobile navigation' : 'Navigation mobile'}
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] backdrop-blur-xl shadow-[0_-4px_20px_rgba(15,23,42,0.08)] lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-center justify-around gap-1">
        {onglets.map((onglet) => {
          const Icone = onglet.icone
          const actif = estCheminActif(pathname, onglet.chemin)
          return (
            <Link
              key={onglet.chemin}
              to={onglet.chemin}
              aria-current={actif ? 'page' : undefined}
              className={cn(
                'flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-semibold no-underline transition-colors',
                actif
                  ? 'bg-primary/10 text-primary dark:bg-indigo-500/18 dark:text-indigo-300'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icone className="size-4.5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate leading-none">{onglet.libelle}</span>
            </Link>
          )
        })}

        {actionRapide && (
          <Link
            to={actionRapide.chemin}
            aria-label={actionRapide.libelle}
            title={actionRapide.libelle}
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-primary)] no-underline transition-transform active:scale-95"
          >
            <Plus className="size-5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </nav>
  )
}

export default BarreNavigationMobile
