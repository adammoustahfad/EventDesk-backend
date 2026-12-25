import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Pagination as PaginationConteneur,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import {
  TAILLES_PAGE_DEFAUT,
  calculerPagesAffichees,
  calculerPlagePagination,
} from '@/utils/pagination'

/**
 * Composant de pagination professionnel et uniforme basé sur shadcn/ui Pagination :
 *  - Navigation complète : Première page, Précédente, numéros avec ellipses (…), Suivante, Dernière page.
 *  - Sélecteur optionnel d'éléments par page (`10`, `20`, `50` + taille initiale).
 *  - Compteur clair de la plage visible en `tabular-nums`.
 *  - Format compact sur mobile (`375 px`) : Précédent · Page X / Y · Suivant sans débordement horizontal.
 */
function Pagination({
  pageCourante,
  nombreTotalPages,
  totalElements,
  parPage,
  taillesPage = TAILLES_PAGE_DEFAUT,
  onChangerPage,
  onChangerParPage = null,
}) {
  const { t } = useLangue()
  const peutChangerTaille = typeof onChangerParPage === 'function' && typeof parPage === 'number'

  // Si aucune sélection de taille n'est proposée et qu'il n'y a qu'une page, on masque la barre.
  if (nombreTotalPages <= 1 && (!peutChangerTaille || !totalElements)) {
    return null
  }

  const aResume = typeof totalElements === 'number' && typeof parPage === 'number'
  const { pageValide, premierElement, dernierElement } = aResume
    ? calculerPlagePagination({ pageCourante, parPage, totalElements })
    : {
        pageValide: Math.min(Math.max(1, pageCourante), Math.max(1, nombreTotalPages)),
        premierElement: null,
        dernierElement: null,
      }

  const pagesAffichees = calculerPagesAffichees(pageValide, nombreTotalPages)
  const estPremiere = pageValide <= 1
  const estDerniere = pageValide >= nombreTotalPages

  return (
    <div className="no-print mt-4 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 md:flex-row">
      {/* Compteur + sélecteur d'éléments par page */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground md:justify-start">
        <span className="tabular-nums">
          {aResume
            ? t('commun.paginationResume', {
                debut: premierElement,
                fin: dernierElement,
                total: totalElements,
              })
            : t('commun.paginationPage', { page: pageValide, total: nombreTotalPages })}
        </span>

        {peutChangerTaille && (
          <div className="inline-flex items-center gap-1.5">
            <span className="text-muted-foreground">{t('commun.elementsParPage')}</span>
            <Select
              value={String(parPage)}
              onValueChange={(valeur) => onChangerParPage(Number(valeur))}
            >
              <SelectTrigger
                aria-label={t('commun.elementsParPageLabel')}
                className="h-8 w-[72px] text-xs tabular-nums"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {taillesPage.map((taille) => (
                  <SelectItem key={taille} value={String(taille)} className="text-xs tabular-nums">
                    {taille}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Contrôles de navigation (affichés si au moins 2 pages) */}
      {nombreTotalPages > 1 && (
        <PaginationConteneur className="mx-0 w-auto justify-end">
          <PaginationContent className="m-0 list-none gap-1 p-0">
            {/* Première page (desktop / tablette >= sm) */}
            <PaginationItem className="hidden sm:block">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t('commun.premierePage')}
                title={t('commun.premierePage')}
                disabled={estPremiere}
                onClick={() => onChangerPage(1)}
                className="size-8"
              >
                <ChevronsLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </PaginationItem>

            {/* Page précédente (mobile & desktop — un seul bouton accessible dans le DOM) */}
            <PaginationItem>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t('commun.pagePrecedente')}
                title={t('commun.pagePrecedente')}
                disabled={estPremiere}
                onClick={() => onChangerPage(pageValide - 1)}
                className="size-9 sm:size-8"
              >
                <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </PaginationItem>

            {/* Indicateur compact sur mobile (< 640 px) : "Page X / Y" */}
            <PaginationItem className="sm:hidden">
              <span className="inline-flex h-9 items-center px-2.5 text-xs font-medium text-foreground tabular-nums">
                {t('commun.paginationCompacte', { page: pageValide, total: nombreTotalPages })}
              </span>
            </PaginationItem>

            {/* Numéros de pages + ellipses sur tablette & desktop (>= 640 px) */}
            {pagesAffichees.map((item) => {
              if (typeof item === 'string') {
                return (
                  <PaginationItem key={item} className="hidden sm:block">
                    <PaginationEllipsis />
                  </PaginationItem>
                )
              }

              const estActive = item === pageValide
              return (
                <PaginationItem key={item} className="hidden sm:block">
                  <Button
                    type="button"
                    variant={estActive ? 'default' : 'outline'}
                    size="icon-sm"
                    aria-label={t('commun.pageNumero', { numero: item })}
                    aria-current={estActive ? 'page' : undefined}
                    onClick={() => {
                      if (!estActive) onChangerPage(item)
                    }}
                    className="size-8 tabular-nums"
                  >
                    {item}
                  </Button>
                </PaginationItem>
              )
            })}

            {/* Page suivante (mobile & desktop — un seul bouton accessible dans le DOM) */}
            <PaginationItem>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t('commun.pageSuivante')}
                title={t('commun.pageSuivante')}
                disabled={estDerniere}
                onClick={() => onChangerPage(pageValide + 1)}
                className="size-9 sm:size-8"
              >
                <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </PaginationItem>

            {/* Dernière page (desktop / tablette >= sm) */}
            <PaginationItem className="hidden sm:block">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label={t('commun.dernierePage')}
                title={t('commun.dernierePage')}
                disabled={estDerniere}
                onClick={() => onChangerPage(nombreTotalPages)}
                className="size-8"
              >
                <ChevronsRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </PaginationConteneur>
      )}
    </div>
  )
}

export default Pagination
