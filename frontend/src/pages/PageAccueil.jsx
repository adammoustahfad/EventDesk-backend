import { useState } from 'react'
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarDays,
  CalendarRange,
  GitBranch,
  Info,
  Lock,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  User,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import EventDeskLogo from '@/components/EventDeskLogo'
import ApercuPlateforme from '@/components/landing/ApercuPlateforme'
import BoutonLangue from '@/components/layout/BoutonLangue'
import BoutonTheme from '@/components/layout/BoutonTheme'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import {
  DELAIS_SLA_EN_HEURES,
  ORDRE_WORKFLOW,
  PRIORITES,
  ROLES,
  obtenirLibellePriorite,
  obtenirLibelleRole,
  obtenirLibelleStatut,
} from '@/utils/constantes'

const STYLES_PRIORITES_SLA = [
  {
    code: PRIORITES.CRITIQUE,
    cleDesc: 'accueil.slaCritiqueDesc',
    badge: 'destructive',
    accent: 'border-rose-500/25 bg-rose-500/[0.05]',
    texte: 'text-rose-600 dark:text-rose-400',
  },
  {
    code: PRIORITES.HAUTE,
    cleDesc: 'accueil.slaHauteDesc',
    badge: 'warning',
    accent: 'border-amber-500/25 bg-amber-500/[0.05]',
    texte: 'text-amber-700 dark:text-amber-300',
  },
  {
    code: PRIORITES.MOYENNE,
    cleDesc: 'accueil.slaMoyenneDesc',
    badge: 'info',
    accent: 'border-sky-500/25 bg-sky-500/[0.05]',
    texte: 'text-sky-700 dark:text-sky-300',
  },
  {
    code: PRIORITES.BASSE,
    cleDesc: 'accueil.slaBasseDesc',
    badge: 'secondary',
    accent: 'border-border bg-muted/35',
    texte: 'text-muted-foreground',
  },
]

/**
 * Page d'accueil vitrine publique (Landing Page) d'EventDesk sur "/".
 * Inspirée d'Eventzilla pour la structure SaaS événementielle (sans billetterie ni paiement),
 * adaptée au design system Indigo/Violet (clair & sombre) et au multilingue FR / EN / AR + RTL.
 */
function PageAccueil() {
  const { langue, estRtl, t } = useLangue()
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false)
  const [anneeCourante] = useState(() => new Date().getFullYear())

  const liensAncres = [
    { href: '#fonctionnalites', libelle: t('accueil.navFonctionnalites') },
    { href: '#workflow-sla', libelle: t('accueil.navWorkflowSla') },
    { href: '#roles', libelle: t('accueil.navRoles') },
  ]

  const metriquesHero = [
    { valeur: t('accueil.metriqueSlaValeur'), libelle: t('accueil.metriqueSlaLabel') },
    { valeur: t('accueil.metriqueWorkflowValeur'), libelle: t('accueil.metriqueWorkflowLabel') },
    { valeur: t('accueil.metriqueRolesValeur'), libelle: t('accueil.metriqueRolesLabel') },
  ]

  const fonctionnalites = [
    {
      icone: CalendarDays,
      titre: t('accueil.fonctions.evenementsTitre'),
      description: t('accueil.fonctions.evenementsDesc'),
      styleIcone: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    },
    {
      icone: GitBranch,
      titre: t('accueil.fonctions.workflowTitre'),
      description: t('accueil.fonctions.workflowDesc'),
      styleIcone: 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
    },
    {
      icone: Timer,
      titre: t('accueil.fonctions.slaTitre'),
      description: t('accueil.fonctions.slaDesc'),
      styleIcone: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    },
    {
      icone: Lock,
      titre: t('accueil.fonctions.notesTitre'),
      description: t('accueil.fonctions.notesDesc'),
      styleIcone: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      icone: BellRing,
      titre: t('accueil.fonctions.mercureTitre'),
      description: t('accueil.fonctions.mercureDesc'),
      styleIcone: 'bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    },
    {
      icone: BarChart3,
      titre: t('accueil.fonctions.dashboardTitre'),
      description: t('accueil.fonctions.dashboardDesc'),
      styleIcone: 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    },
  ]

  const rolesPlateforme = [
    {
      code: ROLES.CLIENT,
      icone: User,
      description: t('accueil.roleClientDesc'),
      styleIcone: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    },
    {
      code: ROLES.TECHNICIEN,
      icone: Wrench,
      description: t('accueil.roleTechnicienDesc'),
      styleIcone: 'bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    },
    {
      code: ROLES.ORGANISATEUR,
      icone: CalendarRange,
      description: t('accueil.roleOrganisateurDesc'),
      styleIcone: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    },
    {
      code: ROLES.ADMINISTRATEUR,
      icone: ShieldCheck,
      description: t('accueil.roleAdminDesc'),
      styleIcone: 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
    },
  ]

  return (
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-background text-foreground">
      {/* -------------------------------------------------------------------- */}
      {/* Navbar publique sticky                                               */}
      {/* -------------------------------------------------------------------- */}
      <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6 lg:px-8">
          <div className="min-w-0 shrink-0">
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

          {/* Liens ancres (ordinateur) */}
          <nav
            aria-label={t('accueil.navAria')}
            className="hidden items-center gap-1 lg:flex"
          >
            {liensAncres.map((lien) => (
              <a
                key={lien.href}
                href={lien.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-accent/70 hover:text-foreground"
              >
                {lien.libelle}
              </a>
            ))}
          </nav>

          {/* Actions de droite : langue, thème et connexion (comptes créés par l'Administrateur) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <BoutonLangue />
            <BoutonTheme />

            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/connexion" className="no-underline">
                {t('accueil.navConnexion')}
              </Link>
            </Button>

            {/* Bouton menu mobile (< lg) */}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-9 lg:hidden"
              aria-label={t('accueil.navMenuOuvrir')}
              aria-expanded={menuMobileOuvert}
              onClick={() => setMenuMobileOuvert(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      {/* Tiroir mobile de la navbar publique (adapté RTL) */}
      <Sheet open={menuMobileOuvert} onOpenChange={setMenuMobileOuvert}>
        <SheetContent
          side={estRtl ? 'right' : 'left'}
          className="w-72 p-0 bg-background text-foreground"
        >
          <SheetHeader className="border-b border-border/70 px-5 py-4">
            <SheetTitle className="text-start">
              <Link
                to="/"
                aria-label="EventDesk - Accueil"
                onClick={() => setMenuMobileOuvert(false)}
                className="group inline-flex items-center rounded-lg no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <EventDeskLogo
                  variant="full"
                  subtitle={t('commun.sousTitreMarque')}
                  iconClassName="transition-transform duration-150 group-hover:scale-[1.04]"
                />
              </Link>
            </SheetTitle>
          </SheetHeader>

          <div className="flex flex-1 flex-col justify-between p-5">
            <nav aria-label={t('accueil.navAria')} className="flex flex-col gap-1">
              {liensAncres.map((lien) => (
                <a
                  key={lien.href}
                  href={lien.href}
                  onClick={() => setMenuMobileOuvert(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground no-underline transition-colors hover:bg-accent"
                >
                  {lien.libelle}
                </a>
              ))}
            </nav>

            <div className="space-y-2.5 border-t border-border/70 pt-4">
              <Button asChild className="h-10.5 w-full">
                <Link
                  to="/connexion"
                  onClick={() => setMenuMobileOuvert(false)}
                  className="no-underline"
                >
                  {t('accueil.navConnexion')}
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <main>
        {/* ------------------------------------------------------------------ */}
        {/* Section Hero                                                       */}
        {/* ------------------------------------------------------------------ */}
        <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-indigo-500/[0.06] via-background to-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 start-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/18"
          />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="default" dot className="px-3 py-1 text-xs">
                <Sparkles className="size-3" aria-hidden="true" />
                {t('accueil.heroBadge')}
              </Badge>

              <h1 className="m-0 text-3xl font-extrabold tracking-tight text-foreground leading-[1.14] sm:text-4xl lg:text-[2.85rem]">
                {t('accueil.heroTitreAvant')}{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-primary to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                  {t('accueil.heroTitreAccent')}
                </span>{' '}
                {t('accueil.heroTitreApres')}
              </h1>

              <p className="m-0 max-w-xl text-sm text-muted-foreground leading-relaxed sm:text-base">
                {t('accueil.heroSousTitre')}
              </p>

              {/* Actions principales (connexion + découverte des fonctionnalités) */}
              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                <Button asChild size="lg" className="h-11 px-6">
                  <Link to="/connexion" className="no-underline">
                    {t('accueil.ctaDemo')}
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>

                <Button asChild variant="outline" size="lg" className="h-11 px-6">
                  <a href="#fonctionnalites" className="no-underline">
                    {t('accueil.navFonctionnalites')}
                  </a>
                </Button>
              </div>

              {/* Chiffres clés métier */}
              <div className="grid grid-cols-3 gap-4 border-t border-border/70 pt-6">
                {metriquesHero.map((metrique) => (
                  <div key={metrique.valeur}>
                    <div className="text-base font-extrabold tracking-tight text-foreground tabular-nums sm:text-lg">
                      {metrique.valeur}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{metrique.libelle}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <ApercuPlateforme />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Section Fonctionnalités clés (6 cartes)                            */}
        {/* ------------------------------------------------------------------ */}
        <section
          id="fonctionnalites"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-3 font-semibold text-primary">
              {t('accueil.sectionFonctBadge')}
            </Badge>
            <h2 className="m-0 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {t('accueil.sectionFonctTitre')}
            </h2>
            <p className="mt-3 mb-0 text-sm text-muted-foreground leading-relaxed sm:text-base">
              {t('accueil.sectionFonctSousTitre')}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fonctionnalites.map((item, index) => {
              const Icone = item.icone
              return (
                <article
                  key={item.titre}
                  className="surface-carte-interactive anim-apparition flex flex-col gap-3 rounded-2xl p-6"
                  style={{ '--delai': `${index * 45}ms` }}
                >
                  <span
                    className={cn(
                      'flex size-11 items-center justify-center rounded-xl',
                      item.styleIcone,
                    )}
                    aria-hidden="true"
                  >
                    <Icone className="size-5" />
                  </span>
                  <h3 className="m-0 text-base font-bold tracking-tight text-foreground">
                    {item.titre}
                  </h3>
                  <p className="m-0 text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </article>
              )
            })}
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Section Workflow 6 statuts & Objectifs SLA                         */}
        {/* ------------------------------------------------------------------ */}
        <section
          id="workflow-sla"
          className="scroll-mt-20 border-y border-border/60 bg-muted/25 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="secondary" className="mb-3 font-semibold text-primary">
                {t('accueil.sectionWorkflowBadge')}
              </Badge>
              <h2 className="m-0 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {t('accueil.sectionWorkflowTitre')}
              </h2>
              <p className="mt-3 mb-0 text-sm text-muted-foreground leading-relaxed sm:text-base">
                {t('accueil.sectionWorkflowSousTitre')}
              </p>
            </div>

            {/* Frise visuelle des 6 étapes du workflow */}
            <div className="surface-carte rounded-2xl p-5 sm:p-7">
              <ol className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-6">
                {ORDRE_WORKFLOW.map((statut, index) => (
                  <li
                    key={statut}
                    className="relative flex flex-col items-start gap-2 rounded-xl border border-border/80 bg-background/80 p-3.5"
                  >
                    <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary/12 font-mono text-xs font-bold text-primary tabular-nums">
                      0{index + 1}
                    </span>
                    <span className="text-sm font-bold text-foreground">
                      {obtenirLibelleStatut(statut, langue)}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <RotateCcw className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{t('accueil.workflowNoteReouverture')}</span>
              </div>
            </div>

            {/* Grille des 4 niveaux de priorité SLA */}
            <div className="mt-8 space-y-6 pt-2">
              <h3 className="m-0 mb-6 text-center text-base font-bold text-foreground sm:text-lg">
                {t('accueil.slaGrilleTitre')}
              </h3>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {STYLES_PRIORITES_SLA.map((niveau) => (
                  <div
                    key={niveau.code}
                    className={cn(
                      'flex flex-col justify-between gap-3 rounded-2xl border p-5',
                      niveau.accent,
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={niveau.badge} dot>
                        {obtenirLibellePriorite(niveau.code, langue)}
                      </Badge>
                      <span
                        className={cn(
                          'font-mono text-xl font-extrabold tabular-nums',
                          niveau.texte,
                        )}
                      >
                        {DELAIS_SLA_EN_HEURES[niveau.code]} {t('commun.heureUnite')}
                      </span>
                    </div>
                    <p className="m-0 text-xs text-muted-foreground leading-relaxed">
                      {t(niveau.cleDesc)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Section des 4 rôles                                                */}
        {/* ------------------------------------------------------------------ */}
        <section
          id="roles"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-3 font-semibold text-primary">
              {t('accueil.sectionRolesBadge')}
            </Badge>
            <h2 className="m-0 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {t('accueil.sectionRolesTitre')}
            </h2>
            <p className="mt-3 mb-0 text-sm text-muted-foreground leading-relaxed sm:text-base">
              {t('accueil.sectionRolesSousTitre')}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {rolesPlateforme.map((item) => {
              const Icone = item.icone
              return (
                <article
                  key={item.code}
                  className="surface-carte-interactive flex flex-col justify-between gap-4 rounded-2xl p-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'flex size-10 items-center justify-center rounded-xl',
                          item.styleIcone,
                        )}
                        aria-hidden="true"
                      >
                        <Icone className="size-5" />
                      </span>
                      <Badge variant="secondary">
                        {t('accueil.roleBadgeEquipeAdmin')}
                      </Badge>
                    </div>

                    <h3 className="m-0 text-base font-bold text-foreground">
                      {obtenirLibelleRole(item.code, langue)}
                    </h3>

                    <p className="m-0 text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Note de gouvernance sur la création des comptes */}
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/[0.05] p-4 text-xs text-muted-foreground sm:text-sm">
            <Info className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
            <p className="m-0 leading-relaxed">{t('accueil.rolesNotice')}</p>
          </div>
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Bandeau d'appel à l'action final                                   */}
        {/* ------------------------------------------------------------------ */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-indigo-600 via-primary to-violet-600 px-6 py-10 text-center text-white shadow-[var(--shadow-primary)] sm:px-12 sm:py-14">
            <div className="mx-auto max-w-2xl space-y-4">
              <h2 className="m-0 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {t('accueil.ctaFinalTitre')}
              </h2>
              <p className="m-0 text-sm text-indigo-100 leading-relaxed sm:text-base">
                {t('accueil.ctaFinalSousTitre')}
              </p>
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row sm:items-center">
                <Button
                  asChild
                  size="lg"
                  className="h-11 bg-white px-6 text-indigo-700 hover:bg-indigo-50"
                >
                  <Link to="/connexion" className="no-underline">
                    {t('accueil.ctaDemo')}
                    <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 border-white/30 bg-white/10 px-6 text-white hover:border-white/55 hover:bg-white/20 hover:text-white focus-visible:border-white/60 focus-visible:bg-white/20 focus-visible:text-white"
                >
                  <a href="#roles" className="no-underline">
                    {t('accueil.navRoles')}
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* -------------------------------------------------------------------- */}
      {/* Footer sobre                                                         */}
      {/* -------------------------------------------------------------------- */}
      <footer className="border-t border-border/70 bg-card/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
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
              <p className="m-0 text-xs text-muted-foreground">{t('accueil.footerTagline')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
              <a
                href="#fonctionnalites"
                className="text-muted-foreground no-underline transition-colors hover:text-foreground"
              >
                {t('accueil.navFonctionnalites')}
              </a>
              <Link
                to="/connexion"
                className="text-primary no-underline transition-colors hover:underline"
              >
                {t('accueil.navConnexion')}
              </Link>
            </div>
          </div>

          <Separator className="my-5" />

          <p className="m-0 text-xs text-muted-foreground tabular-nums">
            {t('accueil.footerDroits', { annee: anneeCourante })}
          </p>
        </div>
      </footer>
    </div>
  )
}

export default PageAccueil
