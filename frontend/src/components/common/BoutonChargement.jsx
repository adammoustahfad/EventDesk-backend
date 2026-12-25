import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Bouton shadcn/ui qui affiche un indicateur de chargement animé et se désactive
 * pendant qu'une action asynchrone (ex. un appel API) est en cours.
 * Empêche ainsi le double clic sur un formulaire.
 */
function BoutonChargement({
  chargement = false,
  disabled = false,
  variant = 'default',
  size = 'default',
  className,
  type = 'button',
  children,
  ...autresProprietes
}) {
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      className={cn(className)}
      disabled={chargement || disabled}
      {...autresProprietes}
    >
      {chargement && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  )
}

export default BoutonChargement
