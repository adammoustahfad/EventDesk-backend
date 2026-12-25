import { useCallback, useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './ThemeContext'

const CLE_STOCKAGE = 'eventdesk-theme'

// Lit le thème enregistré dans le navigateur. Par défaut, l'interface est claire.
function lireThemeInitial() {
  const themeEnregistre = localStorage.getItem(CLE_STOCKAGE)
  return themeEnregistre === 'sombre' ? 'sombre' : 'clair'
}

/**
 * Fournit le thème courant (clair / sombre) à toute l'application.
 * Applique la classe `.dark` sur la balise `<html>` (convention Tailwind CSS / shadcn/ui)
 * et mémorise le choix de l'utilisateur dans localStorage.
 */
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(lireThemeInitial)

  useEffect(() => {
    const estSombre = theme === 'sombre'
    document.documentElement.classList.toggle('dark', estSombre)
    localStorage.setItem(CLE_STOCKAGE, theme)
  }, [theme])

  // Bascule atomique clair ↔ sombre : suspend les transitions le temps d'un repaint
  // pour que surfaces et textes changent sur la même image, sans flash intermédiaire.
  const basculerTheme = useCallback(() => {
    const racine = document.documentElement
    racine.classList.add('sans-transition-theme')
    setTheme((themeActuel) => (themeActuel === 'clair' ? 'sombre' : 'clair'))
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        racine.classList.remove('sans-transition-theme')
      })
    })
  }, [])

  const valeur = useMemo(() => ({ theme, basculerTheme }), [theme, basculerTheme])

  return <ThemeContext.Provider value={valeur}>{children}</ThemeContext.Provider>
}

export default ThemeProvider
