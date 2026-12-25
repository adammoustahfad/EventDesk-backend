/**
 * Fonctions utilitaires pures pour la pagination professionnelle d'EventDesk :
 * calcul des numéros de pages avec ellipses, recalcul de page après changement
 * de taille et normalisation sécurisée des paramètres d'URL.
 */

export const TAILLES_PAGE_DEFAUT = [10, 20, 50]

/**
 * Parse un entier strictement positif (utile pour lire ?page= et ?parPage= dans l'URL).
 */
export function parserEntierPositif(valeur, defaut) {
  const nombre = Number.parseInt(String(valeur ?? ''), 10)
  return Number.isFinite(nombre) && nombre > 0 ? nombre : defaut
}

/**
 * Retourne une copie à jour des paramètres d'URL courants.
 * Dans le navigateur (BrowserRouter), lit `window.location.search` lorsque le chemin
 * correspond afin d'éviter de lire un état périmé pendant une `startTransition` React Router ;
 * dans MemoryRouter (tests unitaires), s'appuie sur `parametresReact`.
 */
export function lireParametresUrlActuels(parametresReact, pathname) {
  if (typeof window !== 'undefined' && pathname && window.location.pathname === pathname) {
    return new URLSearchParams(window.location.search)
  }
  return new URLSearchParams(parametresReact)
}

/**
 * Construit la liste triée et dédoublonnée des tailles de page proposées dans le sélecteur,
 * en incluant toujours `parPageDefaut` et les paliers standards (10, 20, 50).
 */
export function construireTaillesPage(parPageDefaut = 10, taillesBase = TAILLES_PAGE_DEFAUT) {
  return Array.from(new Set([parPageDefaut, ...taillesBase]))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b)
}

/**
 * Valide une taille de page issue de l'URL contre la liste des tailles autorisées.
 */
export function normaliserTaillePage(valeur, taillesAutorisees, parPageDefaut = 10) {
  const nombre = parserEntierPositif(valeur, parPageDefaut)
  return taillesAutorisees.includes(nombre) ? nombre : parPageDefaut
}

/**
 * Calcule les métriques d'une page à partir du total d'éléments et de la taille courante.
 * Recalcule automatiquement la page courante si elle dépasse le nouveau nombre total de pages.
 */
export function calculerPlagePagination({ pageCourante = 1, parPage = 10, totalElements = 0 }) {
  const totalSecurise = Math.max(0, Number(totalElements) || 0)
  const tailleSecurisee = Math.max(1, Number(parPage) || 10)
  const nombreTotalPages = Math.max(1, Math.ceil(totalSecurise / tailleSecurisee))
  const pageValide = Math.min(Math.max(1, Number(pageCourante) || 1), nombreTotalPages)

  const debutIndex = (pageValide - 1) * tailleSecurisee
  const finIndex = debutIndex + tailleSecurisee
  const premierElement = totalSecurise === 0 ? 0 : debutIndex + 1
  const dernierElement = Math.min(finIndex, totalSecurise)

  return {
    nombreTotalPages,
    pageValide,
    debutIndex,
    finIndex,
    premierElement,
    dernierElement,
  }
}

/**
 * Construit la séquence de pages affichées avec des ellipses (`'ellipses-debut'` / `'ellipses-fin'`)
 * lorsque le nombre total de pages dépasse 7.
 *
 * Exemples :
 *  - total = 5, courante = 3        → [1, 2, 3, 4, 5]
 *  - total = 12, courante = 1       → [1, 2, 3, 4, 'ellipses-fin', 12]
 *  - total = 12, courante = 6       → [1, 'ellipses-debut', 5, 6, 7, 'ellipses-fin', 12]
 *  - total = 12, courante = 11      → [1, 'ellipses-debut', 9, 10, 11, 12]
 */
export function calculerPagesAffichees(pageCourante, nombreTotalPages) {
  if (nombreTotalPages <= 0) return []
  if (nombreTotalPages <= 7) {
    return Array.from({ length: nombreTotalPages }, (_, index) => index + 1)
  }

  const page = Math.min(Math.max(1, pageCourante), nombreTotalPages)
  const pages = [1]

  if (page <= 3) {
    pages.push(2, 3, 4, 'ellipses-fin', nombreTotalPages)
    return pages
  }

  if (page >= nombreTotalPages - 2) {
    pages.push(
      'ellipses-debut',
      nombreTotalPages - 3,
      nombreTotalPages - 2,
      nombreTotalPages - 1,
      nombreTotalPages,
    )
    return pages
  }

  pages.push('ellipses-debut', page - 1, page, page + 1, 'ellipses-fin', nombreTotalPages)
  return pages
}

/**
 * Fait défiler doucement vers le haut d'un conteneur (ou de la fenêtre) lors d'un changement
 * de page, en respectant la préférence système `prefers-reduced-motion`.
 */
export function defilerVersHautListe(elementRef = null) {
  if (typeof window === 'undefined') return
  const reduireMouvement =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = reduireMouvement ? 'auto' : 'smooth'

  const cible = elementRef?.current
  if (cible && typeof cible.getBoundingClientRect === 'function') {
    const rect = cible.getBoundingClientRect()
    // Ne scrolle que si le haut de la liste est déjà sorti au-dessus de la zone visible.
    if (rect.top < 80) {
      cible.scrollIntoView({ behavior, block: 'start' })
    }
    return
  }

  if (window.scrollY > 120 && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior })
  }
}
