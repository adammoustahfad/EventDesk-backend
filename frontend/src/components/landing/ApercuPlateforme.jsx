import { BellRing, CalendarDays, CheckCircle2, Clock, Radio, Ticket } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { ORDRE_WORKFLOW, STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'

/**
 * Maquette UI interactive-visuelle de la plateforme EventDesk affichée dans le Hero
 * de la page d'accueil vitrine (100 % React/Tailwind, sans image externe lourde).
 * Illustre un événement actif, un ticket critique avec suivi SLA et le workflow 6 statuts.
 */
function ApercuPlateforme() {
  const { langue, t } = useLangue()
  const indexActif = ORDRE_WORKFLOW.indexOf(STATUTS_TICKET.EN_COURS)

  return (
    <section
      aria-label={t('accueil.apercuAria')}
      className="relative mx-auto w-full max-w-xl anim-entree-carte"
    >
      {/* Halo lumineux discret Indigo/Violet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-indigo-500/18 via-violet-500/10 to-emerald-500/10 blur-2xl dark:from-indigo-500/25 dark:via-violet-500/15"
      />

      <div className="surface-carte relative overflow-hidden rounded-2xl border border-border/80 bg-card/95 backdrop-blur-sm">
        {/* Barre supérieure façon fenêtre SaaS */}
        <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-muted/40 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-rose-400/80" />
            <span className="size-2.5 rounded-full bg-amber-400/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="truncate font-mono text-[11px] font-medium text-muted-foreground">
            eventdesk.app / tickets
          </span>
          <Badge variant="success" dot pulse className="shrink-0 text-[10.5px]">
            {t('accueil.apercuEvenementBadge')}
          </Badge>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {/* Bandeau événement actif */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <CalendarDays className="size-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-foreground sm:text-sm">
                  {t('accueil.apercuEvenementTitre')}
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  {t('accueil.apercuEvenementLieu')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs tabular-nums">
              <div className="rounded-lg bg-background px-2.5 py-1 text-center ring-1 ring-border/70">
                <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  94 %
                </div>
                <div className="text-[10px] text-muted-foreground">{t('accueil.apercuKpiSla')}</div>
              </div>
              <div className="rounded-lg bg-background px-2.5 py-1 text-center ring-1 ring-border/70">
                <div className="text-xs font-extrabold text-primary">
                  {t('accueil.apercuKpiMttrVal')}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {t('accueil.apercuKpiMttr')}
                </div>
              </div>
            </div>
          </div>

          {/* Carte ticket critique + barre SLA */}
          <div className="space-y-3 rounded-xl border border-primary/20 bg-gradient-to-br from-indigo-500/[0.04] via-card to-violet-500/[0.04] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Ticket className="size-4" aria-hidden="true" />
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-xs font-bold text-primary tabular-nums"
                >
                  {t('accueil.apercuTicketRef')}
                </span>
              </div>
              <Badge variant="destructive" dot className="tabular-nums text-[11px]">
                <Clock className="size-3" aria-hidden="true" />
                {t('auth.critique2h')}
              </Badge>
            </div>

            <div>
              <div className="text-sm font-semibold text-foreground leading-snug">
                {t('accueil.apercuTicketTitre')}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {t('accueil.apercuTicketTech')}
              </div>
            </div>

            {/* Progression visuelle du délai SLA */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                <span className="font-semibold text-amber-700 dark:text-amber-300">
                  {t('accueil.apercuSlaRestant')}
                </span>
                <span className="text-muted-foreground">{t('accueil.apercuSlaProgression')}</span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
                aria-hidden="true"
              >
                <div className="h-full w-[63%] rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-500" />
              </div>
            </div>
          </div>

          {/* Workflow strict en 6 statuts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-muted-foreground">
              <span>{t('accueil.apercuWorkflowTitre')}</span>
              <span className="tabular-nums text-primary">4 / 6</span>
            </div>
            <ol className="m-0 grid list-none grid-cols-3 gap-1.5 p-0 sm:grid-cols-6">
              {ORDRE_WORKFLOW.map((statut, index) => {
                const estPasse = index < indexActif
                const estActif = index === indexActif
                return (
                  <li
                    key={statut}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 text-center transition-colors',
                      estActif
                        ? 'border-primary/40 bg-primary/10 text-primary shadow-2xs'
                        : estPasse
                          ? 'border-emerald-500/25 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300'
                          : 'border-border/70 bg-muted/25 text-muted-foreground',
                    )}
                  >
                    <span className="mb-0.5 flex items-center justify-center" aria-hidden="true">
                      {estPasse ? (
                        <CheckCircle2 className="size-3" />
                      ) : estActif ? (
                        <Radio className="size-3 animate-pulse" />
                      ) : (
                        <span className="size-2 rounded-full bg-muted-foreground/35" />
                      )}
                    </span>
                    <span className="w-full truncate text-[10px] font-semibold leading-tight">
                      {obtenirLibelleStatut(statut, langue)}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          <Separator />

          {/* Notification temps réel Mercure */}
          <div className="flex items-center gap-2.5 rounded-xl bg-primary/[0.06] px-3 py-2 text-xs">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <BellRing className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-foreground">
                {t('accueil.apercuMercureTitre')}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {t('accueil.apercuMercureTexte')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ApercuPlateforme
