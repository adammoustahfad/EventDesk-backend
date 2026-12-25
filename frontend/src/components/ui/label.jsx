import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Étiquette de champ de formulaire accessible (Radix Label).
 */
export function Label({ className, ...props }) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'flex items-center gap-2 text-sm leading-none font-medium text-foreground select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
