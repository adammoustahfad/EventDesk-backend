import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Fusionne intelligemment plusieurs classes CSS Tailwind.
 * - clsx gère les classes conditionnelles (chaînes, tableaux, objets).
 * - tailwind-merge résout les conflits de classes utilitaires (ex. "p-2 p-4" → "p-4").
 *
 * Utilitaire standard de shadcn/ui utilisé par tous les composants dans src/components/ui/.
 */
export function cn(...classes) {
  return twMerge(clsx(classes))
}
