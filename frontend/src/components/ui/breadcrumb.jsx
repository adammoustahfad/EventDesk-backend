import { ChevronRight, MoreHorizontal } from 'lucide-react'
import { Slot } from 'radix-ui'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'

/**
 * Fil d'Ariane (Breadcrumb) shadcn/ui utilisé dans l'en-tête principal et les pages de détail.
 */
export function Breadcrumb(props) {
  const { t } = useLangue()
  return <nav aria-label={t('navigation.filAriane')} data-slot="breadcrumb" {...props} />
}

export function BreadcrumbList({ className, ...props }) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        'm-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-sm text-muted-foreground break-words sm:gap-2',
        className,
      )}
      {...props}
    />
  )
}

export function BreadcrumbItem({ className, ...props }) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn('inline-flex items-center gap-1.5', className)}
      {...props}
    />
  )
}

export function BreadcrumbLink({ asChild = false, className, ...props }) {
  const Comp = asChild ? Slot.Root : 'a'
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn('transition-colors hover:text-foreground', className)}
      {...props}
    />
  )
}

export function BreadcrumbPage({ className, ...props }) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn('font-medium text-foreground', className)}
      {...props}
    />
  )
}

export function BreadcrumbSeparator({ children, className, ...props }) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('[&>svg]:size-3.5 text-muted-foreground/70', className)}
      {...props}
    >
      {children ?? <ChevronRight className="rtl:rotate-180" />}
    </li>
  )
}

export function BreadcrumbEllipsis({ className, ...props }) {
  const { t } = useLangue()
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn('flex size-8 items-center justify-center', className)}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">{t('commun.plusElements')}</span>
    </span>
  )
}
