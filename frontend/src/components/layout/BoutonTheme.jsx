import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useLangue } from '@/hooks/useLangue'
import { useTheme } from '@/hooks/useTheme'

/**
 * Bouton de l'en-tête (et des pages d'authentification) permettant
 * de basculer entre le thème clair et le thème sombre.
 */
function BoutonTheme() {
  const { theme, basculerTheme } = useTheme()
  const { t } = useLangue()
  const estSombre = theme === 'sombre'
  const etiquette = estSombre ? t('commun.activerThemeClair') : t('commun.activerThemeSombre')

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={etiquette}
          onClick={basculerTheme}
          className="size-9 shrink-0 text-muted-foreground hover:text-foreground sm:size-8"
        >
          {estSombre ? (
            <Sun className="size-4" aria-hidden="true" />
          ) : (
            <Moon className="size-4" aria-hidden="true" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {estSombre ? t('commun.themeClair') : t('commun.themeSombre')}
      </TooltipContent>
    </Tooltip>
  )
}

export default BoutonTheme
