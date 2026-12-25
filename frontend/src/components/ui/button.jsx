import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'
import { buttonVariants } from './buttonVariants'

/**
 * Bouton principal du design system shadcn/ui.
 * Supporte les variantes : default, destructive, outline, secondary, ghost, link,
 * ainsi que la prop asChild (permet d'habiller un <Link> React Router en bouton).
 */
export function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}
