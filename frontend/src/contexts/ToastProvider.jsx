import { useMemo } from 'react'
import { toast as sonnerToast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { ToastContext } from './ToastContext'

/**
 * Fournit les fonctions d'affichage des notifications toast (propulsées par Sonner) :
 *   succes(message), erreur(message), avertissement(message), info(message).
 *
 * L'API historique du hook useToast() est strictement préservée afin de ne casser
 * aucun appel existant dans les pages et contextes.
 */
function ToastProvider({ children }) {
  const fonctions = useMemo(
    () => ({
      succes: (message) => sonnerToast.success(message),
      erreur: (message) => sonnerToast.error(message),
      avertissement: (message) => sonnerToast.warning(message),
      info: (message) => sonnerToast.info(message),
    }),
    [],
  )

  return (
    <ToastContext.Provider value={fonctions}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  )
}

export default ToastProvider
