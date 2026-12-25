import { useState } from 'react'
import {
  AlertCircle,
  CalendarRange,
  Clock,
  FlaskConical,
  Info,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BoutonChargement from '@/components/common/BoutonChargement'
import ChampMotDePasse from '@/components/common/ChampMotDePasse'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import { LISTE_UTILISATEURS_DEMO, MOT_DE_PASSE_DEMO } from '@/services/mock/utilisateursDemo'
import { MODE_DEMONSTRATION } from '@/utils/configuration'
import { obtenirLibelleRole } from '@/utils/constantes'
import { peutAccederAuChemin, recupererRouteAccueilPourRole } from '@/utils/permissions'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ICONES_PAR_ROLE = {
  ROLE_CLIENT: User,
  ROLE_TECHNICIEN: Wrench,
  ROLE_ORGANISATEUR: CalendarRange,
  ROLE_ADMIN: ShieldCheck,
}

/**
 * Page de connexion d'EventDesk (design shadcn/ui, responsive mobile-first et bilingue FR/EN).
 */
function PageConnexion() {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [resterConnecte, setResterConnecte] = useState(false)
  const [erreursChamps, setErreursChamps] = useState({})
  const [erreurGlobale, setErreurGlobale] = useState('')
  const [cleAnimationErreur, setCleAnimationErreur] = useState(0)
  const [enCours, setEnCours] = useState(false)

  const { connexion, sessionExpiree, effacerAlerteExpiration } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const naviguer = useNavigate()
  const emplacement = useLocation()

  function validerFormulaire() {
    const nouvellesErreurs = {}

    if (!email.trim()) {
      nouvellesErreurs.email = t('auth.erreurEmailVide')
    } else if (!REGEX_EMAIL.test(email.trim())) {
      nouvellesErreurs.email = t('auth.erreurEmailFormat')
    }

    if (!motDePasse) {
      nouvellesErreurs.motDePasse = t('auth.erreurMdpVide')
    }

    setErreursChamps(nouvellesErreurs)
    return Object.keys(nouvellesErreurs).length === 0
  }

  function redirigerApresConnexion(utilisateurConnecte) {
    const origine = emplacement.state?.origine
    const origineValide =
      origine &&
      origine !== '/' &&
      origine !== '/connexion' &&
      origine !== '/acces-refuse' &&
      peutAccederAuChemin(utilisateurConnecte, origine)

    const destination = origineValide
      ? origine
      : recupererRouteAccueilPourRole(utilisateurConnecte.role)

    naviguer(destination, { replace: true })
  }

  async function gererSoumission(evenement) {
    evenement.preventDefault()
    setErreurGlobale('')

    if (!validerFormulaire()) {
      setCleAnimationErreur((n) => n + 1)
      return
    }

    setEnCours(true)
    try {
      const utilisateurConnecte = await connexion(email, motDePasse, resterConnecte)
      toast.succes(t('auth.bienvenueToast', { nom: utilisateurConnecte.nom }))
      redirigerApresConnexion(utilisateurConnecte)
    } catch (erreur) {
      setErreurGlobale(erreur.message || t('auth.erreurConnexion'))
      setCleAnimationErreur((n) => n + 1)
    } finally {
      setEnCours(false)
    }
  }

  function remplirCompteDemonstration(compte) {
    setEmail(compte.email)
    setMotDePasse(MOT_DE_PASSE_DEMO)
    setErreursChamps({})
    setErreurGlobale('')
    effacerAlerteExpiration()
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="anim-entree-carte">
        <CardHeader className="space-y-1">
          <CardTitle className="text-xl font-bold tracking-tight">
            {t('auth.connexionTitre')}
          </CardTitle>
          <CardDescription>{t('auth.connexionSousTitre')}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {sessionExpiree && (
            <div
              role="alert"
              className="anim-apparition-rapide flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300"
            >
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <strong className="font-semibold">{t('auth.sessionExpireeTitre')}</strong>{' '}
                {t('auth.sessionExpireeTexte')}
              </div>
            </div>
          )}

          {erreurGlobale && (
            <div
              key={cleAnimationErreur}
              role="alert"
              className="anim-secousse flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{erreurGlobale}</span>
            </div>
          )}

          <form onSubmit={gererSoumission} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="connexion-email">{t('auth.adresseEmail')}</Label>
              <Input
                id="connexion-email"
                type="email"
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="email"
                value={email}
                disabled={enCours}
                aria-invalid={Boolean(erreursChamps.email)}
                className="h-10.5 sm:h-9"
                onChange={(evenement) => {
                  setEmail(evenement.target.value)
                  if (erreursChamps.email) {
                    setErreursChamps((actuelles) => ({ ...actuelles, email: '' }))
                  }
                }}
              />
              {erreursChamps.email && (
                <p className="anim-apparition-rapide m-0 text-xs font-medium text-destructive">
                  {erreursChamps.email}
                </p>
              )}
            </div>

            <ChampMotDePasse
              id="connexion-mot-de-passe"
              libelle={t('auth.motDePasse')}
              valeur={motDePasse}
              erreur={erreursChamps.motDePasse}
              desactive={enCours}
              onChange={(evenement) => {
                setMotDePasse(evenement.target.value)
                if (erreursChamps.motDePasse) {
                  setErreursChamps((actuelles) => ({ ...actuelles, motDePasse: '' }))
                }
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="rester-connecte"
                  checked={resterConnecte}
                  disabled={enCours}
                  onCheckedChange={(etat) => setResterConnecte(Boolean(etat))}
                />
                <Label
                  htmlFor="rester-connecte"
                  className="cursor-pointer text-xs font-normal text-muted-foreground"
                >
                  {t('auth.resterConnecte')}
                </Label>
              </div>

              <Link
                to="/mot-de-passe-oublie"
                className="text-xs font-medium text-primary no-underline hover:underline"
              >
                {t('auth.motDePasseOublieLien')}
              </Link>
            </div>

            <BoutonChargement
              type="submit"
              className="h-11 w-full sm:h-10"
              size="lg"
              chargement={enCours}
            >
              {enCours ? t('auth.connexionEnCours') : t('auth.seConnecter')}
            </BoutonChargement>
          </form>

          <Separator />

          <div className="space-y-2.5 text-xs">
            <div className="flex items-start gap-2 text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t('auth.infoInscriptionAdmin')}</span>
            </div>

            <div className="flex justify-end">
              <Link
                to="/"
                className="text-muted-foreground no-underline transition-colors hover:text-foreground"
              >
                {t('auth.retourAccueil')}
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {MODE_DEMONSTRATION && (
        <Card
          className="anim-apparition bg-card/95 ring-1 ring-inset ring-primary/15"
          style={{ '--delai': '100ms' }}
        >
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <FlaskConical className="size-3.5 text-primary" aria-hidden="true" />
                {t('auth.comptesDemoTitre')}
              </h3>
              <span className="text-[11px] text-muted-foreground">
                {t('auth.comptesDemoMotDePasse')}{' '}
                <code
                  dir="ltr"
                  className="inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                >
                  {MOT_DE_PASSE_DEMO}
                </code>
              </span>
            </div>

            <p className="m-0 text-xs text-muted-foreground">{t('auth.comptesDemoAide')}</p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {LISTE_UTILISATEURS_DEMO.map((compte) => {
                const IconeRole = ICONES_PAR_ROLE[compte.role] ?? User
                const estSelectionne = email.trim().toLowerCase() === compte.email.toLowerCase()

                return (
                  <button
                    key={compte.role}
                    type="button"
                    disabled={enCours}
                    onClick={() => remplirCompteDemonstration(compte)}
                    className={cn(
                      'flex min-h-12 flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2.5 text-start transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
                      estSelectionne
                        ? 'border-primary bg-primary/8 ring-1 ring-primary/30'
                        : 'border-border bg-background hover:border-primary/40 hover:bg-accent/40',
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <IconeRole className="size-3.5 text-primary" aria-hidden="true" />
                      {obtenirLibelleRole(compte.role, langue)}
                    </span>
                    <span dir="ltr" className="w-full truncate text-start text-[11px] text-muted-foreground">
                      {compte.email}
                    </span>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default PageConnexion
