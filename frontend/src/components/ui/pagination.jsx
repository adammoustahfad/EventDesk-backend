import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { buttonVariants } from './buttonVariants'

/**
 * Primitives de pagination shadcn/ui localisées (FR / EN / AR).
 */
export function Pagination({ className, ...props }) {
  const { t } = useLangue()
  return (
    <nav
      role="navigation"
      aria-label={t('commun.paginationLabel')}
      data-slot="pagination"
      className={cn('flex items-center justify-center', className)}
      {...props}
    />
  )
}

export function PaginationContent({ className, ...props }) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn('flex flex-row items-center gap-1 list-none m-0 p-0', className)}
      {...props}
    />
  )
}

export function PaginationItem(props) {
  return <li data-slot="pagination-item" {...props} />
}

export function PaginationLink({ className, isActive = false, size = 'icon-sm', ...props }) {
  return (
    <button
      type="button"
      aria-current={isActive ? 'page' : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={cn(
        buttonVariants({
          variant: isActive ? 'default' : 'outline',
          size,
        }),
        className,
      )}
      {...props}
    />
  )
}

export function PaginationPrevious({ className, ...props }) {
  const { t } = useLangue()
  return (
    <PaginationLink
      aria-label={t('commun.pagePrecedente')}
      size="sm"
      className={cn('gap-1 px-2.5', className)}
      {...props}
    >
      <ChevronLeft className="size-4 rtl:rotate-180" />
      <span className="hidden sm:inline">{t('commun.precedent')}</span>
    </PaginationLink>
  )
}

export function PaginationNext({ className, ...props }) {
  const { t } = useLangue()
  return (
    <PaginationLink
      aria-label={t('commun.pageSuivante')}
      size="sm"
      className={cn('gap-1 px-2.5', className)}
      {...props}
    >
      <span className="hidden sm:inline">{t('commun.suivant')}</span>
      <ChevronRight className="size-4 rtl:rotate-180" />
    </PaginationLink>
  )
}

export function PaginationEllipsis({ className, ...props }) {
  const { t } = useLangue()
  return (
    <span
      aria-hidden="true"
      data-slot="pagination-ellipsis"
      className={cn('flex size-8 items-center justify-center text-muted-foreground', className)}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">{t('commun.autresPages')}</span>
    </span>
  )
}
