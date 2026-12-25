import { memo } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Cog,
  FolderOpen,
  Lock,
  PlusCircle,
  UserCheck,
} from 'lucide-react'
import Carte from '@/components/common/Carte'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { ORDRE_WORKFLOW, STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'

const ICONES_ETAPES = {
  [STATUTS_TICKET.NOUVEAU]: PlusCircle,
  [STATUTS_TICKET.OUVERT]: FolderOpen,
  [STATUTS_TICKET.AFFECTE]: UserCheck,
  [STATUTS_TICKET.EN_COURS]: Cog,
  [STATUTS_TICKET.RESOLU]: CheckCircle2,
  [STATUTS_TICKET.CLOTURE]: Lock,
}

/**
 * Timeline visuelle du workflow des tickets :
 * Nouveau → Ouvert → Affecté → En cours → Résolu → Clôturé.
 *
 * Prend également en charge `compact = true` pour le panneau latéral sticky
 * de la page détail ticket (disposition verticale compacte).
 */
function TimelineWorkflow({
  volumesParStatut = null,
  statutActuel = null,
  compact = false,
  titre,
  delai = '140ms',
}) {
  const { langue, t } = useLangue()
  const titreAffiche = titre || t('dashboard.timelineDefaut')
  const indexActuel = statutActuel ? ORDRE_WORKFLOW.indexOf(statutActuel) : -1

  // Variante verticale compacte conçue pour le panneau latéral sticky du détail ticket.
  if (compact) {
    return (
      <ol
        aria-label={t('dashboard.timelineAria')}
        className="m-0 list-none space-y-2 p-0"
      >
        {ORDRE_WORKFLOW.map((statut, index) => {
          const Icone = ICONES_ETAPES[statut] ?? PlusCircle
          const estCourante = index === indexActuel
          const estTerminee = indexActuel > -1 && index < indexActuel

          return (
            <li
              key={statut}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition-colors',
                estCourante
                  ? 'bg-primary/10 font-semibold text-primary ring-1 ring-inset ring-primary/25 dark:bg-indigo-500/18 dark:text-indigo-300'
                  : estTerminee
                    ? 'text-foreground/90'
                    : 'text-muted-foreground',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full',
                  estCourante
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : estTerminee
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                <Icone className="size-3.5" />
              </span>

              <span className="flex-1 truncate">{obtenirLibelleStatut(statut, langue)}</span>

              <span className="text-[11px] font-medium tabular-nums opacity-75">
                {estCourante
                  ? t('dashboard.timelineEnCours')
                  : estTerminee
                    ? t('dashboard.timelineValide')
                    : `${index + 1}/6`}
              </span>
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <Carte
      titre={titreAffiche}
      delai={delai}
      actions={
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {t('dashboard.timelineNoteReouverture')}
        </span>
      }
    >
      <ol
        aria-label={t('dashboard.timelineAria')}
        className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-6"
      >
        {ORDRE_WORKFLOW.map((statut, index) => {
          const Icone = ICONES_ETAPES[statut] ?? PlusCircle
          const volume = volumesParStatut ? (volumesParStatut[statut] ?? 0) : null
          const estEtapeCourante = statutActuel
            ? index === indexActuel
            : volume > 0 && statut === STATUTS_TICKET.EN_COURS
          const estTerminee = statutActuel
            ? index < indexActuel
            : statut === STATUTS_TICKET.RESOLU || statut === STATUTS_TICKET.CLOTURE

          return (
            <li
              key={statut}
              style={{ '--delai': `${index * 45}ms` }}
              className={cn(
                'anim-apparition relative flex flex-col items-center gap-2 rounded-xl p-3 text-center transition-all ring-1 ring-inset sm:gap-2.5 sm:p-4',
                estEtapeCourante
                  ? 'bg-primary/8 ring-primary/30 shadow-xs dark:bg-indigo-500/14'
                  : estTerminee
                    ? 'bg-emerald-500/[0.04] ring-emerald-500/20'
                    : 'bg-muted/35 ring-border/70',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-9 items-center justify-center rounded-xl transition-colors',
                  estEtapeCourante
                    ? 'bg-primary text-primary-foreground shadow-[var(--shadow-primary)]'
                    : estTerminee
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'bg-card text-muted-foreground shadow-xs',
                )}
              >
                <Icone className="size-4" />
              </span>

              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground">
                  {obtenirLibelleStatut(statut, langue)}
                </div>
                {volume !== null ? (
                  <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    <strong className="font-bold text-foreground">{volume}</strong>
                    {t('dashboard.suffixeTickets')}
                  </div>
                ) : (
                  <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                    {t('dashboard.timelineEtape', { numero: index + 1 })}
                  </div>
                )}
              </div>

              {index < ORDRE_WORKFLOW.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 -end-3.5 z-10 hidden size-3.5 -translate-y-1/2 text-muted-foreground/50 rtl:rotate-180 lg:block"
                />
              )}
            </li>
          )
        })}
      </ol>
    </Carte>
  )
}

export default memo(TimelineWorkflow)
