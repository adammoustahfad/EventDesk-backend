import { useContext } from 'react'
import { ToastContext } from '../contexts/ToastContext'

/**
 * Donne accès aux fonctions d'affichage des toasts :
 *   const toast = useToast()
 *   toast.succes('Ticket créé avec succès.')
 * Doit être utilisé à l'intérieur de ToastProvider.
 */
export function useToast() {
  const contexte = useContext(ToastContext)
  if (!contexte) {
    throw new Error('useToast doit être utilisé à l\'intérieur de ToastProvider.')
  }
  return contexte
}
