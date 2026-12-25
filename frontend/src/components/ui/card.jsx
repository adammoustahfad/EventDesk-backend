import { cn } from '@/lib/utils'

/**
 * Surface de carte SaaS surélevée : utilise les ombres douces multicouches
 * (--shadow-card) au lieu de bordures grises marquées, avec un padding généreux.
 */
export function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn(
        'surface-carte flex flex-col gap-5 rounded-2xl bg-card py-6 text-card-foreground',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }) {
  return (
    <div
      data-slot="card-header"
      className={cn('grid auto-rows-min items-start gap-1 px-6 has-[data-slot=card-action]:grid-cols-[1fr_auto]', className)}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }) {
  return (
    <h3
      data-slot="card-title"
      className={cn('m-0 text-sm font-semibold tracking-tight text-foreground leading-snug', className)}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }) {
  return (
    <p
      data-slot="card-description"
      className={cn('m-0 text-xs text-muted-foreground leading-relaxed', className)}
      {...props}
    />
  )
}

export function CardAction({ className, ...props }) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn('px-6', className)} {...props} />
}

export function CardFooter({ className, ...props }) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 pt-2', className)}
      {...props}
    />
  )
}
