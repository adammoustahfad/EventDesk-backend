import { useCallback, useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import {
  TAILLES_PAGE_DEFAUT,
  calculerPlagePagination,
  construireTaillesPage,
  defilerVersHautListe,
  lireParametresUrlActuels,
  normaliserTaillePage,
  parserEntierPositif,
} from '@/utils/pagination'

/**
 * Hook réutilisable synchronisant `page` et `parPage` dans les paramètres d'URL,
 * tout en préservant les autres paramètres actifs (filtres, recherche, vue, etc.),
 * la direction d'animation (`TableauAnime`) et le retour fluide en haut de liste.
 */
export function usePaginationUrl({
  totalElements = 0,
  parPageDefaut = 10,
  taillesBase = TAILLES_PAGE_DEFAUT,
  refConteneur = null,
} = {}) {
  const { pathname } = useLocation()
  const [parametresUrl, setParametresUrl] = useSearchParams()
  const [directionPage, setDirectionPage] = useState('suivant')

  const taillesDisponibles = useMemo(
    () => construireTaillesPage(parPageDefaut, taillesBase),
    [parPageDefaut, taillesBase],
  )

  const pageBrute = parserEntierPositif(parametresUrl.get('page'), 1)
  const parPage = normaliserTaillePage(
    parametresUrl.get('parPage'),
    taillesDisponibles,
    parPageDefaut,
  )

  const plage = calculerPlagePagination({
    pageCourante: pageBrute,
    parPage,
    totalElements,
  })

  // Met à jour `page` (et optionnellement `parPage`) dans l'URL sans écraser les autres filtres.
  const ecrirePaginationUrl = useCallback(
    (nouvellePage, nouvelleTaille = parPage) => {
      setParametresUrl(
        (actuels) => {
          const copie = lireParametresUrlActuels(actuels, pathname)
          if (nouvellePage <= 1) {
            copie.delete('page')
          } else {
            copie.set('page', String(nouvellePage))
          }

          if (nouvelleTaille === parPageDefaut) {
            copie.delete('parPage')
          } else {
            copie.set('parPage', String(nouvelleTaille))
          }
          return copie
        },
        { replace: true },
      )
    },
    [parPage, parPageDefaut, pathname, setParametresUrl],
  )

  const changerPage = useCallback(
    (nouvellePage) => {
      const cible = Math.min(Math.max(1, nouvellePage), plage.nombreTotalPages)
      if (cible === plage.pageValide) return
      setDirectionPage(cible < plage.pageValide ? 'precedent' : 'suivant')
      ecrirePaginationUrl(cible, parPage)
      defilerVersHautListe(refConteneur)
    },
    [plage.nombreTotalPages, plage.pageValide, parPage, ecrirePaginationUrl, refConteneur],
  )

  const changerParPage = useCallback(
    (nouvelleTaille) => {
      const tailleValide = normaliserTaillePage(nouvelleTaille, taillesDisponibles, parPageDefaut)
      const nouvellePlage = calculerPlagePagination({
        pageCourante: plage.pageValide,
        parPage: tailleValide,
        totalElements,
      })
      setDirectionPage('suivant')
      ecrirePaginationUrl(nouvellePlage.pageValide, tailleValide)
      defilerVersHautListe(refConteneur)
    },
    [
      taillesDisponibles,
      parPageDefaut,
      plage.pageValide,
      totalElements,
      ecrirePaginationUrl,
      refConteneur,
    ],
  )

  const reinitialiserPage = useCallback(() => {
    setDirectionPage('suivant')
    const courants = lireParametresUrlActuels(parametresUrl, pathname)
    // Évite une navigation replaceState inutile (et toute réécriture de filtres) si ?page= est absent.
    if (!courants.has('page')) return
    setParametresUrl(
      (actuels) => {
        const copie = lireParametresUrlActuels(actuels, pathname)
        copie.delete('page')
        return copie
      },
      { replace: true },
    )
  }, [parametresUrl, pathname, setParametresUrl])

  return {
    parPage,
    taillesDisponibles,
    pageValide: plage.pageValide,
    nombreTotalPages: plage.nombreTotalPages,
    debutIndex: plage.debutIndex,
    finIndex: plage.finIndex,
    directionPage,
    changerPage,
    changerParPage,
    reinitialiserPage,
  }
}
