import {
  AlertTriangle,
  Columns3,
  LayoutGrid,
  RotateCcw,
  Search,
  Table2,
  UserCheck,
  UserX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import {
  ORDRE_WORKFLOW,
  PRIORITES,
  ROLES,
  obtenirLibellePriorite,
  obtenirLibelleStatut,
} from '@/utils/constantes'

/**
 * Barre de filtres compacte (façon Linear / Stripe) avec grille 2 colonnes mobile,
 * raccourcis rapides synchronisés dans l'URL, interrupteur retard SLA et bascule
 * Tableau / Cartes / Kanban.
 */
function BarreFiltresTickets({
  roleUtilisateur,
  recherche,
  onChangerRecherche,
  filtreStatut,
  onChangerStatut,
  filtrePriorite,
  onChangerPriorite,
  filtreEvenement,
  onChangerEvenement,
  evenements = [],
  uniquementEnRetard,
  onChangerUniquementEnRetard,
  filtreRapide = '',
  onChangerFiltreRapide,
  tri,
  onChangerTri,
  modeAffichage,
  onChangerModeAffichage,
  filtresActifs,
  onReinitialiser,
}) {
  const { langue, t } = useLangue()
  const estTechnicien = roleUtilisateur === ROLES.TECHNICIEN

  const raccourcisRapides = [
    { cle: 'mes', libelle: t('tickets.rapideMesTickets'), icone: UserCheck },
    { cle: 'sla', libelle: t('tickets.rapideSlaRisque'), icone: AlertTriangle },
    ...(!estTechnicien
      ? [{ cle: 'non_affectes', libelle: t('tickets.rapideNonAffectes'), icone: UserX }]
      : []),
  ]

  return (
    <div className="no-print surface-carte space-y-2.5 rounded-2xl p-3">
      {/* Ligne principale : recherche pleine largeur sur mobile, puis grille 2 colonnes compacte */}
      <div className="flex flex-col gap-2 xl:flex-row xl:flex-nowrap xl:items-center">
        {/* Recherche intelligente */}
        <div className="relative min-w-0 flex-1 xl:min-w-[200px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 start-3 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="filtre-tickets-recherche"
            type="search"
            aria-label={t('tickets.rechercheLabel')}
            placeholder={t('tickets.recherchePlaceholder')}
            value={recherche}
            onChange={(e) => onChangerRecherche(e.target.value)}
            className="h-10 bg-muted/35 ps-8.5 text-xs focus-visible:bg-card sm:h-9 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        {/* Sélecteurs : grille 2 colonnes sur mobile (< sm), flex fluide au-delà */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center xl:flex-nowrap">
          {/* Statut */}
          <Select value={filtreStatut} onValueChange={onChangerStatut}>
            <SelectTrigger
              id="filtre-tickets-statut"
              aria-label={t('tickets.filtreStatutLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[138px]"
            >
              <SelectValue placeholder={t('tickets.colStatut')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUS">{t('tickets.tousStatuts')}</SelectItem>
              {ORDRE_WORKFLOW.map((statut) => (
                <SelectItem key={statut} value={statut}>
                  {obtenirLibelleStatut(statut, langue)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priorité */}
          <Select value={filtrePriorite} onValueChange={onChangerPriorite}>
            <SelectTrigger
              id="filtre-tickets-priorite"
              aria-label={t('tickets.filtrePrioriteLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[124px]"
            >
              <SelectValue placeholder={t('tickets.colPriorite')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUTES">{t('tickets.toutesPriorites')}</SelectItem>
              {Object.values(PRIORITES).map((priorite) => (
                <SelectItem key={priorite} value={priorite}>
                  {obtenirLibellePriorite(priorite, langue)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Événement (masqué si la liste est indisponible, ex. Technicien) */}
          {evenements.length > 0 && (
            <Select value={filtreEvenement} onValueChange={onChangerEvenement}>
              <SelectTrigger
                id="filtre-tickets-evenement"
                aria-label={t('tickets.filtreEvenementLabel')}
                className="h-9.5 w-full text-xs sm:h-9 sm:w-[168px]"
              >
                <SelectValue placeholder={t('tickets.evenement')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TOUS">{t('tickets.tousEvenements')}</SelectItem>
                {evenements.map((evt) => (
                  <SelectItem key={evt.id} value={String(evt.id)}>
                    {evt.titre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Tri */}
          <Select value={tri} onValueChange={onChangerTri}>
            <SelectTrigger
              id="filtre-tickets-tri"
              aria-label={t('tickets.triLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[150px]"
            >
              <SelectValue placeholder={t('tickets.triPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ECHEANCE_ASC">{t('tickets.triSlaUrgent')}</SelectItem>
              <SelectItem value="CREATION_DESC">{t('tickets.triPlusRecents')}</SelectItem>
              <SelectItem value="PRIORITE_DESC">{t('tickets.triPrioriteHaute')}</SelectItem>
            </SelectContent>
          </Select>

          {/* Interrupteur Retard SLA compact */}
          <label
            htmlFor="filtre-tickets-retard"
            className={cn(
              'inline-flex h-9.5 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2.5 text-xs font-medium transition-colors select-none sm:h-9',
              uniquementEnRetard
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                : 'border-border bg-muted/35 text-muted-foreground hover:text-foreground',
            )}
          >
            <Switch
              id="filtre-tickets-retard"
              checked={uniquementEnRetard}
              onCheckedChange={onChangerUniquementEnRetard}
            />
            <span className="whitespace-nowrap">{t('tickets.retardSla')}</span>
          </label>

          <div className="flex items-center justify-end gap-1.5 sm:ms-auto xl:ms-0">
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

            {/* Bascule Tableau / Cartes / Kanban */}
            <div
              role="group"
              aria-label={t('tickets.modeAffichageLabel')}
              className="inline-flex h-9.5 shrink-0 items-center rounded-lg border border-border bg-muted/40 p-0.5 sm:h-9"
            >
              <button
                type="button"
                aria-pressed={modeAffichage === 'tableau'}
                title={t('tickets.vueTableau')}
                aria-label={t('tickets.vueTableau')}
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
                aria-pressed={modeAffichage === 'cartes'}
                title={t('tickets.vueCartes')}
                aria-label={t('tickets.vueCartes')}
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
                aria-pressed={modeAffichage === 'kanban'}
                title={t('tickets.vueKanban')}
                aria-label={t('tickets.vueKanban')}
                onClick={() => onChangerModeAffichage('kanban')}
                className={cn(
                  'flex size-8 items-center justify-center rounded-md border-0 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-7.5',
                  modeAffichage === 'kanban'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                <Columns3 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Seconde rangée fine : filtres rapides persistés dans l'URL */}
      <div
        role="group"
        aria-label={t('tickets.filtresRapidesLabel')}
        className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5"
      >
        <span className="me-1 text-[11px] font-medium text-muted-foreground">
          {t('tickets.filtresRapidesPrefixe')}
        </span>
        {raccourcisRapides.map((raccourci) => {
          const Icone = raccourci.icone
          const estActif = filtreRapide === raccourci.cle
          return (
            <button
              key={raccourci.cle}
              type="button"
              aria-pressed={estActif}
              onClick={() => onChangerFiltreRapide(estActif ? '' : raccourci.cle)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:py-1',
                estActif
                  ? 'border-primary/40 bg-primary/12 text-primary dark:text-indigo-300'
                  : 'border-border bg-muted/30 text-muted-foreground hover:border-primary/30 hover:text-foreground',
              )}
            >
              <Icone className="size-3" aria-hidden="true" />
              {raccourci.libelle}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default BarreFiltresTickets
