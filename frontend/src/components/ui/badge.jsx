import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em] whitespace-nowrap transition-colors ring-1 ring-inset [&_svg]:size-3 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary/10 text-primary ring-primary/20 dark:bg-indigo-500/18 dark:text-indigo-300 dark:ring-indigo-400/25',
        secondary:
          'bg-muted text-muted-foreground ring-border',
        destructive:
          'bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
        outline:
          'bg-transparent text-foreground ring-border',
        success:
          'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
        warning:
          'bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
        info:
          'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

// Couleur du petit point indicateur pour le style "pill" fin (ex: ● En cours, ● Critique).
const COULEURS_POINT = {
  default: 'bg-indigo-500 dark:bg-indigo-400',
  secondary: 'bg-slate-400 dark:bg-slate-500',
  destructive: 'bg-rose-500 dark:bg-rose-400',
  outline: 'bg-foreground/60',
  success: 'bg-emerald-500 dark:bg-emerald-400',
  warning: 'bg-amber-500 dark:bg-amber-400',
  info: 'bg-sky-500 dark:bg-sky-400',
}

/**
 * Pastille "pill" fine avec support optionnel d'un point coloré (`dot`, `pulse`)
 * pour les statuts, priorités, rôles et indicateurs SLA.
 */
export function Badge({ className, variant = 'default', dot = false, pulse = false, children, ...props }) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span className="relative flex size-1.5 shrink-0" aria-hidden="true">
          {pulse && (
            <span
              className={cn(
                'absolute inline-flex h-full w-full animate-ping rounded-full opacity-60',
                COULEURS_POINT[variant] ?? COULEURS_POINT.default,
              )}
            />
          )}
          <span
            className={cn(
              'relative inline-flex size-1.5 rounded-full',
              COULEURS_POINT[variant] ?? COULEURS_POINT.default,
            )}
          />
        </span>
      )}
      {children}
    </span>
  )
}
