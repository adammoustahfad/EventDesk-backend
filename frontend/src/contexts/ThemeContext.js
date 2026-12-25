import { createContext } from 'react'

/**
 * Contexte du thème (clair / sombre).
 * Il est fourni par ThemeProvider et utilisé via le hook useTheme.
 */
export const ThemeContext = createContext(null)
