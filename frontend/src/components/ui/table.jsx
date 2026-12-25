import { cn } from '@/lib/utils'

/**
 * Tableau de données SaaS aéré (padding confortable, hover subtil, tabular-nums).
 */
export function Table({ className, ...props }) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]"
    >
      <table
        data-slot="table"
        className={cn('w-full caption-bottom border-collapse text-sm tabular-nums', className)}
        {...props}
      />
    </div>
  )
}

export function TableHeader({ className, ...props }) {
  return (
    <thead
      data-slot="table-header"
      className={cn('[&_tr]:border-b [&_tr]:border-border/80', className)}
      {...props}
    />
  )
}

export function TableBody({ className, ...props }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_tr:last-child]:border-0', className)}
      {...props}
    />
  )
}

export function TableFooter({ className, ...props }) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t bg-muted/40 font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  )
}

export function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b border-border/60 transition-colors duration-150 hover:bg-primary/[0.03] dark:hover:bg-white/[0.03] data-[state=selected]:bg-accent/50',
        className,
      )}
      {...props}
    />
  )
}

export function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-10 px-3 text-start align-middle text-[11px] font-semibold tracking-wider text-muted-foreground uppercase whitespace-nowrap sm:h-11 sm:px-4',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }) {
  return (
    <td
      data-slot="table-cell"
      className={cn('px-3 py-3 align-middle text-foreground sm:px-4 sm:py-3.5', className)}
      {...props}
    />
  )
}

export function TableCaption({ className, ...props }) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-4 text-xs text-muted-foreground', className)}
      {...props}
    />
  )
}
