import { useState } from 'react'
import EventDeskLogo from '@/components/EventDeskLogo'
import { useLangue } from '@/hooks/useLangue'
import { formaterDateHeure } from '@/utils/formatDate'

/**
 * En-tête éditorial réservé à l'impression / export PDF (`@media print`).
 * Affiche le logo EventDesk, le titre du rapport, la date/heure de génération
 * ainsi que le résumé de la période ou des filtres actifs.
 */
function EnTeteImpression({ titre, resume = '', filtres = '', dateGeneration = '' }) {
  const { langue, t } = useLangue()
  const [dateInitiale] = useState(() => new Date().toISOString())
  const horodatage = formaterDateHeure(dateGeneration || dateInitiale, langue)

  return (
    <div className="print-only print-avoid-break mb-5 border-b-2 border-slate-300 pb-3.5 text-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          {/* Emblème vectoriel autonome EventDesk en couleur exacte pour le PDF */}
          <EventDeskLogo variant="icon" iconClassName="size-8 shadow-none" />
          <div>
            <p className="m-0 text-xs font-bold tracking-wider text-indigo-700 uppercase">
              {t('commun.eventdesk')} · {t('commun.sousTitreMarque')}
            </p>
            <p className="m-0 mt-0.5 text-lg font-extrabold text-slate-900">{titre}</p>
          </div>
        </div>

        <div className="text-end text-[11px] font-medium text-slate-600 tabular-nums">
          {t('commun.imprimeLe', { date: horodatage })}
        </div>
      </div>

      {resume && <p className="m-0 mt-2.5 text-xs font-semibold text-slate-800">{resume}</p>}

      {filtres && (
        <p className="m-0 mt-1 text-[11px] text-slate-600">
          {t('commun.filtresActifsImpression', { filtres })}
        </p>
      )}
    </div>
  )
}

export default EnTeteImpression
