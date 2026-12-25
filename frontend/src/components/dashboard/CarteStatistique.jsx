import { memo } from 'react'
import { ArrowUpRight, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import CompteurAnime from '@/components/common/CompteurAnime'
import { cn } from '@/lib/utils'

// Conteneurs colorés subtils (avec anneau fin) pour l'icône de chaque carte KPI.
const STYLES_VARIANTES = {
  primaire:
    'bg-indigo-500/10 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25',
  succes:
    'bg-emerald-500/10 text-emerald-600 ring-1 ring-inset ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  attention:
    'bg-amber-500/12 text-amber-600 ring-1 ring-inset ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
  danger:
    'bg-rose-500/10 text-rose-600 ring-1 ring-inset ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
  info:
    'bg-sky-500/10 text-sky-600 ring-1 ring-inset ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  neutre:
    'bg-muted text-muted-foreground ring-1 ring-inset ring-border',
}

// Style des badges de tendance (positif / négatif / attention / neutre).
const STYLES_TENDANCE = {
  positif:
    'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  negatif:
    'bg-rose-500/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  attention:
    'bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  neutre:
    'bg-muted text-muted-foreground',
}

/**
 * Carte KPI SaaS (style Stripe / Linear) :
 *  - grand chiffre ultra-lisible en tabular-nums (CompteurAnime ou texte formaté MTTR) ;
 *  - icône dans un conteneur coloré subtil ;
 *  - badge de variation sémantique (la flèche reflète le sens numérique, la couleur le sens métier) ;
 *  - actionnable au clic lorsque `lien` est fourni (redirection filtrée vers `/tickets`).
 */
function CarteStatistique({
  titre,
  valeur,
  valeurTexte = null,
  suffixe = '',
  icone: Icone,
  variante = 'primaire',
  tendance = null,
  detail,
  lien = null,
  ariaLabelLien = null,
  delai = '0ms',
}) {
  const directionFleche =
    tendance?.fleche ??
    (tendance?.sens === 'positif' ? 'haut' : tendance?.sens === 'negatif' ? 'bas' : 'stable')

  const IconeTendance =
    directionFleche === 'haut'
      ? TrendingUp
      : directionFleche === 'bas'
        ? TrendingDown
        : Minus

  const contenu = (
    <>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <span className="min-w-0 text-xs font-medium text-muted-foreground leading-snug sm:text-[13px]">
          {titre}
        </span>
        {Icone && (
          <span
            aria-hidden="true"
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-10',
              STYLES_VARIANTES[variante] ?? STYLES_VARIANTES.primaire,
            )}
          >
            <Icone className="size-4 sm:size-[19px]" strokeWidth={1.9} />
          </span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 sm:mt-3">
        <div className="text-2xl font-extrabold tracking-tight text-foreground tabular-nums leading-none sm:text-3xl">
          {valeurTexte !== null ? (
            <span data-valeur={valeur ?? ''} className="tabular-nums">
              {valeurTexte}
            </span>
          ) : (
            <CompteurAnime valeur={valeur} suffixe={suffixe} />
          )}
        </div>

        {tendance && (
          <span
            title={tendance.titre}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
              STYLES_TENDANCE[tendance.sens] ?? STYLES_TENDANCE.neutre,
            )}
          >
            <IconeTendance className="size-3 shrink-0" aria-hidden="true" />
            <span dir="ltr">{tendance.libelle}</span>
          </span>
        )}
      </div>

      {detail && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground tabular-nums">
          <span className="min-w-0 truncate">{detail}</span>
          {lien && (
            <ArrowUpRight
              className="size-3.5 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </div>
      )}
    </>
  )

  const classesCarte =
    'surface-carte-interactive anim-apparition flex h-full flex-col justify-between rounded-2xl p-4 sm:p-6'

  if (lien) {
    return (
      <Link
        to={lien}
        data-kpi={titre}
        aria-label={ariaLabelLien || titre}
        className={cn(
          classesCarte,
          'group no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring',
        )}
        style={{ '--delai': delai }}
      >
        {contenu}
      </Link>
    )
  }

  return (
    <div data-kpi={titre} className={classesCarte} style={{ '--delai': delai }}>
      {contenu}
    </div>
  )
}

export default memo(CarteStatistique)
