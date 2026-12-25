import { createContext } from 'react'

/**
 * Contexte des notifications "toast" (petits messages de confirmation ou d'erreur).
 * Il est fourni par ToastProvider et utilisé via le hook useToast.
 */
export const ToastContext = createContext(null)
