import { FlaskConical, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import { ROLES, obtenirLibelleRole } from '@/utils/constantes'

/**
 * Bandeau discret affiché en haut de l'application tant que le mode démonstration
 * est actif (VITE_USE_MOCK_API=true). Optimisé pour rester compact sur mobile.
 */
function BandeauDemonstration({ role, onChangerRole, onSimulerExpiration }) {
  const { langue, t } = useLangue()

  return (
    <div
      role="note"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-secondary px-3 py-1.5 text-xs text-primary dark:text-indigo-300 sm:px-6 lg:px-8"
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
        <span>
          {t('commun.modeDemonstration')}
          <span className="hidden sm:inline">{t('commun.modeDemoBandeauSuite')}</span>
        </span>
      </span>

      <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-wrap">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial">
          <span className="hidden font-medium text-muted-foreground sm:inline">
            {t('commun.apercuRole')}
          </span>
          <Select value={role} onValueChange={onChangerRole}>
            <SelectTrigger
              aria-label={t('commun.apercuRoleLabel')}
              className="h-8 w-full border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-xs sm:h-7 sm:w-[155px]"
            >
              <SelectValue placeholder={t('commun.choisirRole')} />
            </SelectTrigger>
            <SelectContent align="end">
              {Object.values(ROLES).map((codeRole) => (
                <SelectItem key={codeRole} value={codeRole} className="text-xs">
                  {obtenirLibelleRole(codeRole, langue)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {onSimulerExpiration && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            title={t('commun.simulerExpirationTitre')}
            onClick={onSimulerExpiration}
            className="h-8 shrink-0 px-2.5 text-xs sm:h-7"
          >
            <History className="size-3.5" aria-hidden="true" />
            <span>{t('commun.simulerExpiration')}</span>
          </Button>
        )}
      </div>
    </div>
  )
}

export default BandeauDemonstration
