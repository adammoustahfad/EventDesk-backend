import { createContext } from 'react'

/**
 * Contexte de suivi global du chargement (barre de progression haute).
 * Séparé de ChargementProvider.jsx pour respecter la règle Oxlint `react/only-export-components`.
 */
export const ChargementContext = createContext({
  enChargement: false,
  visible: false,
  progression: 0,
  demarrerChargement: () => {},
  terminerChargement: () => {},
  executerAvecChargement: async (action) => action(),
  declencherTransitionRoute: () => {},
})
