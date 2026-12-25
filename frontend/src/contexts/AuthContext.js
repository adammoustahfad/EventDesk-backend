import { createContext } from 'react'

/**
 * Contexte d'authentification d'EventDesk.
 * Il est fourni par AuthProvider et consommé via le hook useAuth().
 */
export const AuthContext = createContext(null)
