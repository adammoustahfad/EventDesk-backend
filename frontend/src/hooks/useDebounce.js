import { useEffect, useState } from 'react'

/**
 * Retarde la mise à jour d'une valeur (ex. champ de recherche) afin d'éviter
 * de recalculer les filtres et de re-rendre les listes à chaque frappe clavier.
 *
 * Particularité ergonomique : si la valeur devient vide (effacement ou bouton
 * « Réinitialiser »), la valeur différée est mise à jour immédiatement sans attente.
 *
 * @param {string} valeur - Valeur source saisie par l'utilisateur.
 * @param {number} [delaiMs=200] - Délai de stabilisation en millisecondes.
 */
export function useDebounce(valeur, delaiMs = 200) {
  const [valeurDifferee, setValeurDifferee] = useState(valeur)

  useEffect(() => {
    // Lorsque le champ est vidé, la liste se réinitialise immédiatement.
    if (valeur === '' || delaiMs <= 0) {
      const minuteurImmediat = window.setTimeout(() => {
        setValeurDifferee(valeur)
      }, 0)
      return () => window.clearTimeout(minuteurImmediat)
    }

    const minuteur = window.setTimeout(() => {
      setValeurDifferee(valeur)
    }, delaiMs)

    return () => window.clearTimeout(minuteur)
  }, [valeur, delaiMs])

  return valeur === '' ? '' : valeurDifferee
}
