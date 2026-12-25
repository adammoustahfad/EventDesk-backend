import { useChargement } from '@/hooks/useChargement'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Barre de progression fine (2,5 px) fixée tout en haut de l'écran.
 * Rendue au-dessus du Header (`z-[70]`), totalement non bloquante (`pointer-events-none`),
 * avec dégradé Indigo/Violet et lueur discrète cohérente avec le design system EventDesk.
 */
function BarreProgression() {
  const { visible, progression } = useChargement()
  const { t } = useLangue()
  const valeurArrondie = Math.round(progression)

  return (
    <div
      role="progressbar"
      aria-label={t('commun.chargementEnCours')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={valeurArrondie}
      aria-hidden={!visible}
      data-slot="barre-progression"
      className={cn(
        'no-print pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] overflow-hidden transition-opacity duration-200',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <div
        className="barre-progression-remplissage relative h-full bg-gradient-to-r from-primary via-indigo-400 to-violet-500 shadow-[0_0_10px_rgba(79,70,229,0.55)] rtl:bg-gradient-to-l dark:from-indigo-500 dark:via-indigo-400 dark:to-violet-400"
        style={{ width: `${progression}%` }}
      >
        <span
          aria-hidden="true"
          className="barre-progression-lueur absolute top-0 end-0 h-full w-20 bg-gradient-to-r from-transparent via-white/50 to-white/80 rtl:bg-gradient-to-l"
        />
      </div>
    </div>
  )
}

export default BarreProgression
