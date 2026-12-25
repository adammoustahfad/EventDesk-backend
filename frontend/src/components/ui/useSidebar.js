import { useContext } from 'react'
import { SidebarContext } from './sidebarContext'

/**
 * Accède à l'état de la sidebar (reduite, basculerReduction, ouverteMobile, setOuverteMobile).
 */
export function useSidebar() {
  const contexte = useContext(SidebarContext)
  if (!contexte) {
    throw new Error("useSidebar doit être utilisé à l'intérieur de SidebarProvider.")
  }
  return contexte
}
