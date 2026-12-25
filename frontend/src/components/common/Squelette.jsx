import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Bloc de chargement animé (skeleton loader) basé sur shadcn/ui Skeleton.
 * Exemple : <Squelette largeur="60%" hauteur="1.2rem" />
 */
function Squelette({ largeur = '100%', hauteur = '1rem', className }) {
  return (
    <Skeleton
      className={cn('block', className)}
      style={{ width: largeur, height: hauteur }}
      aria-hidden="true"
    />
  )
}

export default Squelette
