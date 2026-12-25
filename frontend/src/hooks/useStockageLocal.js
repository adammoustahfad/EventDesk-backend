import { useEffect, useState } from 'react'

/**
 * Comme useState, mais la valeur est aussi mémorisée dans le navigateur
 * (localStorage). Elle est donc conservée quand on recharge la page.
 *
 * Exemple : const [reduite, setReduite] = useStockageLocal('sidebar-reduite', false)
 */
export function useStockageLocal(cle, valeurParDefaut) {
  const [valeur, setValeur] = useState(() => {
    try {
      const valeurEnregistree = localStorage.getItem(cle)
      return valeurEnregistree === null ? valeurParDefaut : JSON.parse(valeurEnregistree)
    } catch {
      // Valeur illisible ou stockage indisponible : on repart de la valeur par défaut.
      return valeurParDefaut
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(cle, JSON.stringify(valeur))
    } catch {
      // Stockage indisponible (navigation privée, quota...) : on ignore l'erreur.
    }
  }, [cle, valeur])

  return [valeur, setValeur]
}
