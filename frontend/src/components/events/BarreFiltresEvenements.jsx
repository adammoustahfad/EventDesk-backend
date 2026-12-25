import { CalendarDays, LayoutGrid, RotateCcw, Search, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Barre de filtres compacte sur une seule ligne desktop, et grille 2 colonnes fluide sur mobile.
 */
function BarreFiltresEvenements({
  recherche,
  onChangerRecherche,
  filtreStatut,
  onChangerStatut,
  filtreArchive,
  onChangerArchive,
  tri,
  onChangerTri,
  modeAffichage,
  onChangerModeAffichage,
  peutVoirArchives,
  filtresActifs,
  onReinitialiser,
}) {
  const { t } = useLangue()

  return (
    <div className="no-print surface-carte flex flex-col gap-2.5 rounded-2xl p-3 lg:flex-row lg:flex-nowrap lg:items-center lg:gap-2">
      {/* Recherche pleine largeur sur mobile */}
      <div className="relative min-w-0 flex-1 lg:min-w-[200px]">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="filtre-evenements-recherche"
          type="search"
          aria-label={t('evenements.rechercheLabel')}
          placeholder={t('evenements.recherchePlaceholder')}
          value={recherche}
          onChange={(evenement) => onChangerRecherche(evenement.target.value)}
          className="h-10 bg-muted/35 ps-8.5 text-xs focus-visible:bg-card sm:h-9 [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {/* Sélecteurs disposés en grille 2 colonnes compacte sur mobile, puis en ligne sur desktop */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:flex-nowrap">
        {/* Calendrier */}
        <Select value={filtreStatut} onValueChange={onChangerStatut}>
          <SelectTrigger
            id="filtre-evenements-statut"
            aria-label={t('evenements.filtreCalendrierLabel')}
            className="h-9.5 w-full text-xs sm:h-9 sm:w-[140px]"
          >
            <SelectValue placeholder={t('evenements.calendrierPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TOUS">{t('evenements.tousStatuts')}</SelectItem>
            <SelectItem value="EN_COURS">{t('evenements.statuts.EN_COURS')}</SelectItem>
            <SelectItem value="A_VENIR">{t('evenements.statuts.A_VENIR')}</SelectItem>
            <SelectItem value="TERMINE">{t('evenements.termines')}</SelectItem>
          </SelectContent>
        </Select>

        {/* Archivage */}
        {peutVoirArchives && (
          <Select value={filtreArchive} onValueChange={onChangerArchive}>
            <SelectTrigger
              id="filtre-evenements-archive"
              aria-label={t('evenements.filtreArchivageLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[155px]"
            >
              <SelectValue placeholder={t('evenements.archivagePlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIFS">{t('evenements.actifsUniquement')}</SelectItem>
              <SelectItem value="ARCHIVES">{t('evenements.kpiArchives')}</SelectItem>
              <SelectItem value="TOUS">{t('evenements.tous')}</SelectItem>
            </SelectContent>
          </Select>
        )}

        {/* Tri */}
        <Select value={tri} onValueChange={onChangerTri}>
          <SelectTrigger
            id="filtre-evenements-tri"
            aria-label={t('evenements.triLabel')}
            className="h-9.5 w-full text-xs sm:h-9 sm:w-[148px]"
          >
            <SelectValue placeholder={t('evenements.triPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="DATE_DESC">{t('evenements.triDateDesc')}</SelectItem>
            <SelectItem value="DATE_ASC">{t('evenements.triDateAsc')}</SelectItem>
            <SelectItem value="TITRE_ASC">{t('evenements.triTitreAsc')}</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center justify-end gap-1.5 sm:ms-auto lg:ms-0">
          {filtresActifs && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-9 sm:size-8"
              title={t('commun.reinitialiserFiltres')}
              aria-label={t('commun.reinitialiserFiltres')}
              onClick={onReinitialiser}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </Button>
          )}

          {/* Bascule Cartes / Tableau / Calendrier */}
          <div
            role="group"
            aria-label={t('evenements.modeAffichageLabel')}
            className="inline-flex h-9.5 shrink-0 items-center rounded-lg border border-border bg-muted/40 p-0.5 sm:h-9"
          >
            <button
              type="button"
              aria-pressed={modeAffichage === 'cartes'}
              title={t('evenements.vueCartes')}
              aria-label={t('evenements.vueCartes')}
              onClick={() => onChangerModeAffichage('cartes')}
              className={cn(
                'flex size-8 items-center justify-center rounded-md border-0 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7.5',
                modeAffichage === 'cartes'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={modeAffichage === 'tableau'}
              title={t('evenements.vueTableau')}
              aria-label={t('evenements.vueTableau')}
              onClick={() => onChangerModeAffichage('tableau')}
              className={cn(
                'flex size-8 items-center justify-center rounded-md border-0 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7.5',
                modeAffichage === 'tableau'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <Table2 className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={modeAffichage === 'calendrier'}
              title={t('evenements.vueCalendrier')}
              aria-label={t('evenements.vueCalendrier')}
              onClick={() => onChangerModeAffichage('calendrier')}
              className={cn(
                'flex size-8 items-center justify-center rounded-md border-0 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7.5',
                modeAffichage === 'calendrier'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <CalendarDays className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BarreFiltresEvenements
