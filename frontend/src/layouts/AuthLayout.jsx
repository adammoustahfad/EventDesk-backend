import { useState } from 'react'
import { CheckCircle2, Clock, FlaskConical, ShieldCheck, Ticket } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import EventDeskLogo from '@/components/EventDeskLogo'
import BoutonLangue from '@/components/layout/BoutonLangue'
import BoutonTheme from '@/components/layout/BoutonTheme'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { MODE_DEMONSTRATION } from '@/utils/configuration'

/**
 * Gabarit des pages d'authentification (connexion, mot de passe oublié, réinitialisation).
 * - Desktop (>= lg) : mise en page SaaS en deux colonnes (présentation + formulaire).
 * - Mobile (< lg) : en-tête épuré avec FR/EN + thème, bandeau mobile de bienvenue compact
 *   et carte formulaire optimisée pour le tactile (375 px).
 */
function AuthLayout() {
  const emplacement = useLocation()
  const { t } = useLangue()
  const [anneeCourante] = useState(() => new Date().getFullYear())

  const piliersPlateforme = [
    t('auth.pilierEvenements'),
    t('auth.pilierTicketsSla'),
    t('auth.pilierWorkflow'),
    t('auth.pilierMercure'),
  ]

  const chiffresCles = [
    { valeur: t('auth.kpiDelaisValeur'), libelle: t('auth.kpiDelaisLibelle') },
    { valeur: t('auth.kpiEtapesValeur'), libelle: t('auth.kpiEtapesLibelle') },
    { valeur: t('auth.kpiRolesValeur'), libelle: t('auth.kpiRolesLibelle') },
  ]

  return (
    <div className="grid min-h-[100dvh] w-full bg-background text-foreground lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Panneau visuel EventDesk (affiché sur ordinateur) */}
      <aside
        aria-label={t('auth.presentationLabel')}
        className="relative hidden flex-col justify-between overflow-hidden border-e border-border bg-sidebar p-10 text-sidebar-foreground lg:flex xl:p-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/18"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-violet-500/10 blur-3xl dark:bg-violet-500/15"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            aria-label="EventDesk - Accueil"
            className="group inline-flex items-center rounded-lg no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <EventDeskLogo
              variant="full"
              subtitle={t('commun.sousTitreMarque')}
              iconClassName="transition-transform duration-150 group-hover:scale-[1.04]"
            />
          </Link>
          <Badge variant="secondary" className="gap-1.5 font-medium">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            JWT · Symfony 7
          </Badge>
        </div>

        <div className="relative z-10 my-auto max-w-lg py-8 anim-apparition">
          <Badge variant="default" dot className="mb-4">
            {t('auth.badgeGestion')}
          </Badge>

          <h1 className="m-0 text-3xl font-extrabold tracking-tight text-foreground xl:text-4xl leading-[1.15]">
            {t('auth.heroTitre')}{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
              {t('auth.heroAccent')}
            </span>
          </h1>

          <p className="mt-4 mb-6 text-sm text-muted-foreground leading-relaxed xl:text-base">
            {t('auth.heroDescription')}
          </p>

          <div className="mb-7 flex flex-wrap gap-2">
            {piliersPlateforme.map((pilier) => (
              <Badge key={pilier} variant="secondary" className="font-medium">
                {pilier}
              </Badge>
            ))}
          </div>

          <Card className="bg-card/95 backdrop-blur-xs py-0">
            <CardContent className="space-y-3.5 p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="default" dot pulse>
                  {t('auth.suiviSlaDirect')}
                </Badge>
                <Badge variant="destructive" dot className="tabular-nums">
                  <Clock className="size-3" aria-hidden="true" />
                  {t('auth.critique2h')}
                </Badge>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Ticket className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {t('auth.exempleTicketTitre')}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {t('auth.exempleTicketSousTitre')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs">
                <span className="text-muted-foreground">{t('auth.statutEnCours')}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {t('auth.slaRespectes94')}
                </span>
              </div>
            </CardContent>
          </Card>

          <div className="mt-7 grid grid-cols-3 gap-4 border-t border-border pt-6">
            {chiffresCles.map((kpi) => (
              <div key={kpi.valeur}>
                <div className="text-lg font-bold tracking-tight text-foreground">{kpi.valeur}</div>
                <div className="text-xs text-muted-foreground">{kpi.libelle}</div>
              </div>
            ))}
          </div>
        </div>

        <footer className="relative z-10 text-xs text-muted-foreground tabular-nums">
          © {anneeCourante} {t('auth.piedPresentation')}
        </footer>
      </aside>

      {/* Colonne du formulaire (mobile-first) */}
      <div className="flex min-h-[100dvh] flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background/85 px-3.5 backdrop-blur-xl sm:h-16 sm:border-b-0 sm:bg-transparent sm:px-6 lg:px-8">
          <div className="lg:hidden">
            <Link
              to="/"
              aria-label="EventDesk - Accueil"
              className="group inline-flex items-center rounded-lg no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <EventDeskLogo
                variant="full"
                subtitle={t('commun.sousTitreMarque')}
                iconClassName="transition-transform duration-150 group-hover:scale-[1.04]"
              />
            </Link>
          </div>

          <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
            {MODE_DEMONSTRATION && (
              <Badge variant="secondary" className="hidden gap-1.5 text-primary sm:inline-flex">
                <FlaskConical className="size-3.5" aria-hidden="true" />
                {t('commun.modeDemonstration')}
              </Badge>
            )}
            <BoutonLangue />
            <BoutonTheme />
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center justify-start px-3.5 pt-4 pb-8 sm:justify-center sm:px-6 sm:py-8">
          {/* En-tête mobile léger pour situer la plateforme sans repousser le formulaire */}
          <div className="mb-4 w-full max-w-md rounded-2xl border border-primary/15 bg-gradient-to-br from-indigo-500/[0.08] via-card to-violet-500/[0.06] p-4 lg:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="default" dot className="text-[10.5px]">
                {t('auth.badgeGestion')}
              </Badge>
              {MODE_DEMONSTRATION && (
                <Badge variant="secondary" className="gap-1 text-[10.5px] text-primary sm:hidden">
                  <FlaskConical className="size-3" aria-hidden="true" />
                  {t('commun.modeDemonstration')}
                </Badge>
              )}
            </div>
            <p className="m-0 mt-2 text-sm font-bold tracking-tight text-foreground">
              {t('auth.heroTitre')}{' '}
              <span className="text-primary">{t('auth.heroAccent')}</span>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {chiffresCles.map((kpi) => (
                <span
                  key={kpi.valeur}
                  className="rounded-md bg-background/80 px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground ring-1 ring-border/70"
                >
                  {kpi.valeur}
                </span>
              ))}
            </div>
          </div>

          <div key={emplacement.pathname} className="w-full max-w-md transition-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AuthLayout
