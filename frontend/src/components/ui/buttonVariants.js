import { cva } from 'class-variance-authority'

/**
 * Variantes visuelles du composant Button — style SaaS premium (ombres fines,
 * accent indigo lumineux, micro-feedback au clic).
 */
export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*="size-"])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-ring/45 focus-visible:ring-[3px] cursor-pointer active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[var(--shadow-primary)] hover:bg-primary/92 hover:brightness-105',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 focus-visible:ring-destructive/30',
        outline:
          'border border-border bg-card text-foreground shadow-xs hover:border-primary/50 hover:bg-primary/10 hover:text-primary focus-visible:border-primary/60 focus-visible:bg-primary/10 focus-visible:text-primary dark:hover:border-primary/60 dark:hover:bg-primary/15 dark:hover:text-indigo-300 dark:focus-visible:border-primary/60 dark:focus-visible:bg-primary/15 dark:focus-visible:text-indigo-300',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost:
          'text-foreground/85 hover:bg-accent hover:text-accent-foreground',
        link:
          'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg gap-1.5 px-3 text-xs',
        lg: 'h-10 rounded-lg px-5',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)
