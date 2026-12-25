import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CLE_STOCKAGE_LANGUE,
  LANGUES_DISPONIBLES,
  LANGUE_DEFAUT,
  lireLangueActive,
  obtenirDirectionPourLangue,
  traduire,
} from '@/i18n/traduction'
import { LangueContext } from './LangueContext'

/**
 * Fournit la langue courante ("fr" par défaut, "en" ou "ar") et la direction associée
 * ("ltr" ou "rtl") à toute l'application. Persiste le choix dans localStorage['eventdesk-langue']
 * et synchronise dynamiquement les attributs `lang` et `dir` de la balise <html>.
 */
function LangueProvider({ children }) {
  const [langue, setLangue] = useState(lireLangueActive)
  const direction = obtenirDirectionPourLangue(langue)
  const estRtl = direction === 'rtl'

  useEffect(() => {
    document.documentElement.lang = langue
    document.documentElement.dir = direction
    try {
      localStorage.setItem(CLE_STOCKAGE_LANGUE, langue)
    } catch {
      // Stockage indisponible (navigation privée, quota...) : on continue en mémoire.
    }
  }, [langue, direction])

  const changerLangue = useCallback((nouvelleLangue) => {
    if (LANGUES_DISPONIBLES.includes(nouvelleLangue)) {
      setLangue(nouvelleLangue)
    } else {
      setLangue(LANGUE_DEFAUT)
    }
  }, [])

  const basculerLangue = useCallback(() => {
    setLangue((actuelle) => {
      const index = LANGUES_DISPONIBLES.indexOf(actuelle)
      return LANGUES_DISPONIBLES[(index + 1) % LANGUES_DISPONIBLES.length]
    })
  }, [])

  const t = useCallback((cle, params) => traduire(cle, langue, params), [langue])

  const valeur = useMemo(
    () => ({ langue, direction, estRtl, changerLangue, basculerLangue, t }),
    [langue, direction, estRtl, changerLangue, basculerLangue, t],
  )

  return <LangueContext.Provider value={valeur}>{children}</LangueContext.Provider>
}

export default LangueProvider
