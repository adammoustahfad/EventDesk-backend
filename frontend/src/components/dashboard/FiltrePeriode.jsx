import { CalendarDays, Download, Printer, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

const PERIODES = [
  { valeur: '7j', cle: 'dashboard.periode7j' },
  { valeur: '30j', cle: 'dashboard.periode30j' },
  { valeur: '90j', cle: 'dashboard.periode90j' },
]

/**
 * Barre de contrôle analytique du tableau de bord :
 *  - filtre de période segmenté (7 j, 30 j, 90 j) ;
 *  - filtre par événement (masqué pour ROLE_TECHNICIEN selon ISSUE-01) ;
 *  - heure de dernière actualisation + bouton Actualiser ;
 *  - boutons d'export CSV et impression PDF (réservés à Organisateur et Administrateur).
 */
function FiltrePeriode({
  periode,
  onChangerPeriode,
  evenementId = 'TOUS',
  evenements = [],
  afficherFiltreEvenement = false,
  onChangerEvenement = null,
  derniereActualisation = '',
  onActualiser,
  peutExporter = false,
  onExporterCsv = null,
  onImprimerPdf = null,
  chargement = false,
}) {
  const { t } = useLangue()

  return (
    <div className="no-print flex w-full flex-col gap-2 lg:w-auto lg:items-end">
      <div className="flex w-full flex-wrap items-center gap-2 lg:justify-end">
        {/* Sélecteur d'événement (masqué pour le technicien) */}
        {afficherFiltreEvenement && evenements.length > 0 && onChangerEvenement && (
          <Select
            value={evenementId}
            disabled={chargement}
            onValueChange={onChangerEvenement}
          >
            <SelectTrigger
              id="filtre-dashboard-evenement"
              aria-label={t('dashboard.filtreEvenementLabel')}
              className="h-9.5 w-full bg-card text-xs sm:h-9 sm:w-[200px]"
            >
              <CalendarDays
                className="me-1.5 size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <SelectValue placeholder={t('dashboard.tousEvenements')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUS">{t('dashboard.tousEvenements')}</SelectItem>
              {evenements.map((evt) => (
                <SelectItem key={evt.id} value={String(evt.id)}>
                  {evt.titre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Sélecteur de période (7 j / 30 j / 90 j) */}
        <div
          role="group"
          aria-label={t('dashboard.filtrePeriodeLabel')}
          className="inline-flex flex-1 items-center rounded-xl border border-border bg-card p-1 shadow-xs sm:flex-initial"
        >
          {PERIODES.map((option) => {
            const estActive = option.valeur === periode
            return (
              <button
                key={option.valeur}
                type="button"
                aria-pressed={estActive}
                disabled={chargement}
                onClick={() => onChangerPeriode(option.valeur)}
                className={cn(
                  'flex-1 rounded-lg border-0 px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:flex-initial sm:px-3',
                  estActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t(option.cle)}
              </button>
            )
          })}
        </div>

        {/* Bouton d'actualisation */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9.5 sm:h-9"
          aria-label={t('commun.actualiserDonnees')}
          title={t('commun.actualiser')}
          disabled={chargement}
          onClick={onActualiser}
        >
          <RefreshCw className={cn('size-3.5', chargement && 'animate-spin')} aria-hidden="true" />
          <span className="hidden md:inline">{t('commun.actualiser')}</span>
        </Button>

        {/* Export CSV + impression PDF (Organisateur / Admin) */}
        {peutExporter && onExporterCsv && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9.5 sm:h-9"
            aria-label={t('dashboard.exporterStatsCsv')}
            title={t('dashboard.exporterStatsCsv')}
            disabled={chargement}
            onClick={onExporterCsv}
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('dashboard.exporterStatsCsv')}</span>
          </Button>
        )}

        {peutExporter && onImprimerPdf && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9.5 sm:h-9"
            aria-label={t('dashboard.imprimerStatsPdf')}
            title={t('dashboard.imprimerStatsPdf')}
            disabled={chargement}
            onClick={onImprimerPdf}
          >
            <Printer className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('dashboard.imprimerStatsPdf')}</span>
          </Button>
        )}
      </div>

      {/* Horodatage discret de la dernière actualisation */}
      {derniereActualisation && (
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {t('dashboard.derniereActualisation', { heure: derniereActualisation })}
        </span>
      )}
    </div>
  )
}

export default FiltrePeriode
