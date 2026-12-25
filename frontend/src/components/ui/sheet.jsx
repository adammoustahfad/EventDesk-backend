import { X } from 'lucide-react'
import { Dialog as SheetPrimitive } from 'radix-ui'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Panneau latéral coulissant (Sheet) utilisé notamment pour la sidebar mobile.
 */
export function Sheet(props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

export function SheetTrigger(props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

export function SheetClose(props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

export function SheetContent({ className, children, side = 'left', showClose = true, ...props }) {
  const { t } = useLangue()
  const classesCote =
    side === 'right'
      ? 'ui-sheet-right inset-y-0 right-0 h-full w-3/4 max-w-sm border-l'
      : 'ui-sheet-left inset-y-0 left-0 h-full w-72 max-w-[85vw] border-r'

  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="ui-overlay fixed inset-0 z-[1150] bg-black/50 backdrop-blur-[2px]" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          'fixed z-[1160] flex flex-col border-border bg-background text-foreground shadow-xl outline-none',
          classesCote,
          className,
        )}
        {...props}
      >
        {children}
        {showClose && (
          <SheetPrimitive.Close
            aria-label={t('commun.fermerPanneau')}
            className="absolute top-4 end-4 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="size-4" />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

export function SheetHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 p-4', className)} {...props} />
}

export function SheetTitle({ className, ...props }) {
  return (
    <SheetPrimitive.Title
      className={cn('text-base font-semibold text-foreground', className)}
      {...props}
    />
  )
}

export function SheetDescription({ className, ...props }) {
  return (
    <SheetPrimitive.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}
