import { useContext } from 'react'
import { ChargementContext } from '@/contexts/ChargementContext'

/**
 * Hook permettant de lire ou piloter la barre de progression de chargement globale.
 */
export function useChargement() {
  return useContext(ChargementContext)
}
