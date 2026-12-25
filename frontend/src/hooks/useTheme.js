import { useContext } from 'react'
import { ThemeContext } from '../contexts/ThemeContext'

/**
 * Donne accès au thème courant ("clair" ou "sombre") et à la fonction
 * basculerTheme(). Doit être utilisé à l'intérieur de ThemeProvider.
 */
export function useTheme() {
  const contexte = useContext(ThemeContext)
  if (!contexte) {
    throw new Error('useTheme doit être utilisé à l\'intérieur de ThemeProvider.')
  }
  return contexte
}
