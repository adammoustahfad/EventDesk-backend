import { cn } from '@/lib/utils'

/**
 * Bloc squelette animé indiquant le chargement d'un contenu.
 */
export function Skeleton({ className, ...props }) {
  return (
    <div
      data-slot="skeleton"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  )
}
