import { useContext } from 'react'
import { LangueContext } from '@/contexts/LangueContext'

/**
 * Hook d'accès à la langue active ("fr" | "en" | "ar"), à la direction ("ltr" | "rtl"),
 * à `estRtl`, à `changerLangue` et à `t(cle, params)`.
 */
export function useLangue() {
  return useContext(LangueContext)
}
