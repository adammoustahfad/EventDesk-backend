import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * Logo autonome officiel d'EventDesk (SVG géométrique minimaliste + typographie).
 *
 * Design cohérent avec la palette de `src/styles/shadcn-tokens.css` :
 *  - Accent Indigo / Violet : #4f46e5 → #6366f1 → #7c3aed (clair et sombre)
 *  - Accent SLA émeraude discret : #34d399
 *  - Icône géométrique unifiée évoquant à la fois un calendrier (attaches supérieures + bandeau)
 *    et un ticket de support (encoches latérales + coche de résolution).
 *
 * Props :
 *  - variant : "full" (icône + typographie EventDesk) | "icon" (icône seule)
 *  - className : classes utilitaires appliquées au conteneur racine
 *  - iconClassName : surcharge optionnelle de la taille de l'icône (par défaut size-9)
 *  - subtitle : sous-titre discret optionnel sous le mot-symbole (affiché uniquement en variant="full")
 */
function EventDeskLogo({
  variant = 'full',
  className = '',
  iconClassName = '',
  subtitle = '',
}) {
  // Identifiants SVG uniques par instance pour éviter toute collision de dégradé dans le DOM.
  const identifiant = useId().replace(/:/g, '')
  const idDegrade = `eventdesk-mark-bg-${identifiant}`
  const idReflet = `eventdesk-mark-shine-${identifiant}`
  const estIconeSeule = variant === 'icon'

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center select-none',
        estIconeSeule ? 'justify-center' : 'gap-2.5',
        className,
      )}
    >
      {/* Emblème géométrique Calendrier + Ticket (aligné avec public/favicon.svg) */}
      <span
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl shadow-[var(--shadow-primary)] ring-1 ring-inset ring-white/15 dark:ring-indigo-300/20',
          iconClassName,
        )}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          fill="none"
          role={estIconeSeule ? 'img' : undefined}
          aria-label={estIconeSeule ? 'EventDesk' : undefined}
          aria-hidden={estIconeSeule ? undefined : true}
          className="size-full rounded-xl"
        >
          <defs>
            <linearGradient
              id={idDegrade}
              x1="6"
              y1="4"
              x2="58"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="52%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
            <linearGradient
              id={idReflet}
              x1="32"
              y1="2"
              x2="32"
              y2="34"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Squircle principal Indigo / Violet */}
          <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${idDegrade})`} />
          <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${idReflet})`} />
          <rect
            x="3"
            y="3"
            width="58"
            height="58"
            rx="14"
            stroke="#ffffff"
            strokeOpacity="0.2"
            strokeWidth="1.75"
          />

          {/* Attaches supérieures du calendrier */}
          <rect x="21" y="11" width="4.5" height="9" rx="2.25" fill="#ffffff" />
          <rect x="38.5" y="11" width="4.5" height="9" rx="2.25" fill="#ffffff" />

          {/* Silhouette unifiée Calendrier + Ticket avec encoches latérales */}
          <path
            d="M15 21.5C15 18.46 17.46 16 20.5 16H43.5C46.54 16 49 18.46 49 21.5V30.5C46.51 30.5 44.5 32.51 44.5 35C44.5 37.49 46.51 39.5 49 39.5V44.5C49 47.54 46.54 50 43.5 50H20.5C17.46 50 15 47.54 15 44.5V39.5C17.49 39.5 19.5 37.49 19.5 35C19.5 32.51 17.49 30.5 15 30.5V21.5Z"
            fill="#ffffff"
            fillOpacity="0.14"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Bandeau supérieur géométrique du calendrier */}
          <path
            d="M16.5 25.5H47.5"
            stroke="#ffffff"
            strokeOpacity="0.88"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Coche minimaliste de résolution de ticket */}
          <path
            d="M25.5 37.8L30.2 42.3L39.2 32.8"
            stroke="#ffffff"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Point émeraude discret évoquant le suivi SLA actif */}
          <circle cx="48" cy="16" r="4" fill="#34d399" stroke="#4f46e5" strokeWidth="1.8" />
        </svg>
      </span>

      {/* Typographie bicolore adaptée au mode clair / sombre */}
      {!estIconeSeule && (
        <span className="flex min-w-0 flex-col justify-center gap-0.5 text-start">
          <span
            dir="ltr"
            className="truncate text-[15px] font-extrabold tracking-tight text-foreground leading-none"
          >
            Event
            <span className="text-primary dark:text-indigo-400">Desk</span>
          </span>
          {subtitle && (
            <span className="truncate text-[11px] font-medium text-muted-foreground leading-none">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  )
}

export default EventDeskLogo
