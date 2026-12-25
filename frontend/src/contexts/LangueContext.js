import { createContext } from 'react'
import { LANGUE_DEFAUT, traduire } from '@/i18n/traduction'

/**
 * Contexte de langue (séparé de LangueProvider.jsx pour respecter Oxlint react/only-export-components).
 * Une valeur par défaut en français permet aux composants isolés en tests unitaires
 * de s'afficher proprement même sans être entourés d'un LangueProvider.
 */
export const LangueContext = createContext({
  langue: LANGUE_DEFAUT,
  direction: 'ltr',
  estRtl: false,
  changerLangue: () => {},
  basculerLangue: () => {},
  t: (cle, params) => traduire(cle, LANGUE_DEFAUT, params),
})
