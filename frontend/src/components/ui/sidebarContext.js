import { createContext } from 'react'

/**
 * Contexte interne de la Sidebar shadcn/ui (état réduit desktop + tiroir mobile).
 * Séparé dans son propre fichier pour respecter react/only-export-components.
 */
export const SidebarContext = createContext(null)
