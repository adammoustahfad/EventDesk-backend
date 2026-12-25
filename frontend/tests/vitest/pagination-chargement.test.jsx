import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BarreProgression from '@/components/common/BarreProgression'
import Pagination from '@/components/common/Pagination'
import ChargementProvider from '@/contexts/ChargementProvider'
import LangueProvider from '@/contexts/LangueProvider'
import { usePaginationUrl } from '@/hooks/usePaginationUrl'
import {
  calculerPagesAffichees,
  calculerPlagePagination,
  construireTaillesPage,
  normaliserTaillePage,
} from '@/utils/pagination'
import {
  demarrerChargementGlobal,
  lireCompteurChargementGlobal,
  reinitialiserChargementGlobal,
  suivrePromesseChargement,
  terminerChargementGlobal,
} from '@/utils/suiviChargement'

// Composant harnais pour tester usePaginationUrl en conditions réelles avec MemoryRouter.
function HarnaisPaginationUrl({ totalElements = 65, parPageDefaut = 10 }) {
  const emplacement = useLocation()
  const {
    parPage,
    taillesDisponibles,
    pageValide,
    nombreTotalPages,
    changerPage,
    changerParPage,
    reinitialiserPage,
  } = usePaginationUrl({
    totalElements,
    parPageDefaut,
  })

  return (
    <div>
      <span data-testid="url-search">{emplacement.search}</span>
      <span data-testid="page-valide">{pageValide}</span>
      <span data-testid="par-page">{parPage}</span>
      <span data-testid="total-pages">{nombreTotalPages}</span>
      <span data-testid="tailles">{taillesDisponibles.join(',')}</span>
      <button type="button" onClick={() => changerPage(3)}>
        Aller page 3
      </button>
      <button type="button" onClick={() => changerParPage(50)}>
        Passer à 50
      </button>
      <button type="button" onClick={reinitialiserPage}>
        Simuler filtre
      </button>
    </div>
  )
}

describe('Pagination professionnelle et suivi global de chargement', () => {
  beforeEach(() => {
    localStorage.clear()
    reinitialiserChargementGlobal()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    reinitialiserChargementGlobal()
  })

  it('calcule correctement les numéros de pages et les ellipses', () => {
    expect(calculerPagesAffichees(1, 0)).toEqual([])
    expect(calculerPagesAffichees(3, 5)).toEqual([1, 2, 3, 4, 5])
    expect(calculerPagesAffichees(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])

    // Au début d'une longue liste (> 7 pages)
    expect(calculerPagesAffichees(1, 12)).toEqual([1, 2, 3, 4, 'ellipses-fin', 12])
    expect(calculerPagesAffichees(3, 12)).toEqual([1, 2, 3, 4, 'ellipses-fin', 12])

    // Au milieu d'une longue liste : ellipses des deux côtés
    expect(calculerPagesAffichees(6, 12)).toEqual([
      1,
      'ellipses-debut',
      5,
      6,
      7,
      'ellipses-fin',
      12,
    ])

    // Vers la fin d'une longue liste
    expect(calculerPagesAffichees(10, 12)).toEqual([1, 'ellipses-debut', 9, 10, 11, 12])
    expect(calculerPagesAffichees(12, 12)).toEqual([1, 'ellipses-debut', 9, 10, 11, 12])
  })

  it('recalcule automatiquement la page courante lors dun changement de taille ou de total', () => {
    // 42 éléments à 10/page -> 5 pages ; page 4 -> éléments 31 à 40
    expect(
      calculerPlagePagination({ pageCourante: 4, parPage: 10, totalElements: 42 }),
    ).toEqual({
      nombreTotalPages: 5,
      pageValide: 4,
      debutIndex: 30,
      finIndex: 40,
      premierElement: 31,
      dernierElement: 40,
    })

    // Passage à 50/page -> 1 seule page : la page 4 est bornée automatiquement à 1
    expect(
      calculerPlagePagination({ pageCourante: 4, parPage: 50, totalElements: 42 }),
    ).toEqual({
      nombreTotalPages: 1,
      pageValide: 1,
      debutIndex: 0,
      finIndex: 50,
      premierElement: 1,
      dernierElement: 42,
    })

    // Liste vide -> indices propres sans valeur négative
    expect(
      calculerPlagePagination({ pageCourante: 2, parPage: 10, totalElements: 0 }),
    ).toEqual({
      nombreTotalPages: 1,
      pageValide: 1,
      debutIndex: 0,
      finIndex: 10,
      premierElement: 0,
      dernierElement: 0,
    })

    // Tailles de page triées et normalisées
    const tailles = construireTaillesPage(6)
    expect(tailles).toEqual([6, 10, 20, 50])
    expect(normaliserTaillePage('20', tailles, 6)).toBe(20)
    expect(normaliserTaillePage('999', tailles, 6)).toBe(6)
    expect(normaliserTaillePage('invalide', tailles, 6)).toBe(6)
  })

  it('rend les contrôles ARIA de Pagination et déclenche les actions de navigation', async () => {
    const utilisateur = userEvent.setup()
    const onChangerPage = vi.fn()
    const onChangerParPage = vi.fn()

    render(
      <LangueProvider>
        <Pagination
          pageCourante={5}
          nombreTotalPages={12}
          totalElements={120}
          parPage={10}
          onChangerPage={onChangerPage}
          onChangerParPage={onChangerParPage}
        />
      </LangueProvider>,
    )

    // Compteur clair et format compact mobile
    expect(screen.getByText(/Affichage de 41 à 50 sur 120 éléments/)).toBeInTheDocument()
    expect(screen.getByText('Page 5 / 12')).toBeInTheDocument()

    // Page active marquée via aria-current="page"
    const boutonPage5 = screen.getByRole('button', { name: 'Page 5' })
    expect(boutonPage5).toHaveAttribute('aria-current', 'page')

    // Navigation Première / Précédente / Numéro / Suivante / Dernière
    await utilisateur.click(screen.getByRole('button', { name: 'Première page' }))
    expect(onChangerPage).toHaveBeenLastCalledWith(1)

    await utilisateur.click(screen.getByRole('button', { name: 'Page précédente' }))
    expect(onChangerPage).toHaveBeenLastCalledWith(4)

    await utilisateur.click(screen.getByRole('button', { name: 'Page 6' }))
    expect(onChangerPage).toHaveBeenLastCalledWith(6)

    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    expect(onChangerPage).toHaveBeenLastCalledWith(6)

    await utilisateur.click(screen.getByRole('button', { name: 'Dernière page' }))
    expect(onChangerPage).toHaveBeenLastCalledWith(12)
  })

  it('synchronise page/parPage dans URL, borne la page et réinitialise sur filtrage', async () => {
    const utilisateur = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/tickets?statut=OUVERT&page=4&parPage=10']}>
        <HarnaisPaginationUrl totalElements={65} parPageDefaut={10} />
      </MemoryRouter>,
    )

    expect(screen.getByTestId('page-valide')).toHaveTextContent('4')
    expect(screen.getByTestId('total-pages')).toHaveTextContent('7')

    // Passage à 50 éléments/page (65 éléments -> 2 pages) : page 4 recalée à 2, filtre conservé
    await utilisateur.click(screen.getByRole('button', { name: 'Passer à 50' }))
    expect(screen.getByTestId('par-page')).toHaveTextContent('50')
    expect(screen.getByTestId('page-valide')).toHaveTextContent('2')
    expect(screen.getByTestId('total-pages')).toHaveTextContent('2')
    expect(screen.getByTestId('url-search')).toHaveTextContent('statut=OUVERT')
    expect(screen.getByTestId('url-search')).toHaveTextContent('parPage=50')
    expect(screen.getByTestId('url-search')).toHaveTextContent('page=2')

    // Changement de filtre -> retour automatique à la page 1, filtre et parPage conservés
    await utilisateur.click(screen.getByRole('button', { name: 'Simuler filtre' }))
    expect(screen.getByTestId('page-valide')).toHaveTextContent('1')
    expect(screen.getByTestId('url-search')).toHaveTextContent('statut=OUVERT')
    expect(screen.getByTestId('url-search')).toHaveTextContent('parPage=50')
    expect(screen.getByTestId('url-search').textContent).not.toContain('page=')
  })

  it('décrémente toujours le compteur global même si une promesse échoue', async () => {
    expect(lireCompteurChargementGlobal()).toBe(0)

    const resultat = await suivrePromesseChargement(Promise.resolve('ok'))
    expect(resultat).toBe('ok')
    expect(lireCompteurChargementGlobal()).toBe(0)

    await expect(
      suivrePromesseChargement(Promise.reject(new Error('Erreur réseau simulée'))),
    ).rejects.toThrow('Erreur réseau simulée')

    // Garantit que la barre de progression ne reste jamais bloquée après une erreur réseau.
    expect(lireCompteurChargementGlobal()).toBe(0)
  })

  it('anime BarreProgression jusquà 100 % puis la masque proprement', () => {
    vi.useFakeTimers()

    render(
      <LangueProvider>
        <ChargementProvider>
          <BarreProgression />
        </ChargementProvider>
      </LangueProvider>,
    )

    const barre = screen.getByRole('progressbar', { hidden: true })
    expect(barre).toHaveAttribute('aria-hidden', 'true')
    expect(barre).toHaveAttribute('aria-valuenow', '0')

    act(() => {
      demarrerChargementGlobal()
    })

    expect(barre).toHaveAttribute('aria-hidden', 'false')
    expect(Number(barre.getAttribute('aria-valuenow'))).toBeGreaterThan(0)

    act(() => {
      vi.advanceTimersByTime(400)
    })
    const progressionIntermediaire = Number(barre.getAttribute('aria-valuenow'))
    expect(progressionIntermediaire).toBeGreaterThan(18)
    expect(progressionIntermediaire).toBeLessThanOrEqual(92)

    act(() => {
      terminerChargementGlobal()
    })
    expect(barre).toHaveAttribute('aria-valuenow', '100')

    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(barre).toHaveAttribute('aria-hidden', 'true')
    expect(barre).toHaveAttribute('aria-valuenow', '0')
  })
})
