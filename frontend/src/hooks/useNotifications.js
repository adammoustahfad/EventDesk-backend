import { useContext } from 'react'
import { NotificationContext } from '../contexts/NotificationContext'

/**
 * Donne accès aux notifications et aux actions associées :
 *   const { notifications, nombreNonLues, marquerCommeLue, marquerToutesCommeLues } = useNotifications()
 */
export function useNotifications() {
  const contexte = useContext(NotificationContext)
  if (!contexte) {
    throw new Error("useNotifications doit être utilisé à l'intérieur de NotificationProvider.")
  }
  return contexte
}
