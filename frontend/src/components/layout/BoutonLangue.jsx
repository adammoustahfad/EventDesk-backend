import { Languages } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

const OPTIONS_LANGUE = [
  { code: 'fr', cleNom: 'commun.langueFr' },
  { code: 'en', cleNom: 'commun.langueEn' },
  { code: 'ar', cleNom: 'commun.langueAr' },
]

/**
 * Sélecteur de langue compact « FR | EN | AR » placé dans l'en-tête et sur les écrans
 * d'authentification. Bascule instantanément toute l'interface (dont le mode RTL) sans rechargement.
 */
function BoutonLangue({ className }) {
  const { langue, changerLangue, t } = useLangue()

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="group"
          aria-label={t('commun.changerLangue')}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-0.5 rounded-lg border border-border/80 bg-card/85 p-0.5 shadow-xs sm:h-8',
            className,
          )}
        >
          <Languages
            className="mx-1 hidden size-3.5 text-muted-foreground sm:block"
            aria-hidden="true"
          />
          {OPTIONS_LANGUE.map(({ code, cleNom }) => {
            const actif = langue === code
            return (
              <button
                key={code}
                type="button"
                aria-pressed={actif}
                aria-label={t(cleNom)}
                onClick={() => changerLangue(code)}
                className={cn(
                  'flex h-full min-w-7 items-center justify-center rounded-md border-0 px-1.5 text-[11px] font-bold uppercase tracking-wide transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  actif
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {code}
              </button>
            )
          })}
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t('commun.changerLangue')} (FR / EN / AR)</TooltipContent>
    </Tooltip>
  )
}

export default BoutonLangue
