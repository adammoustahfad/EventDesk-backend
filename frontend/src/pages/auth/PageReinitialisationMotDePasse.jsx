import { useState } from 'react'
import { AlertCircle, CheckCircle2, Circle, Link2Off } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import BoutonChargement from '@/components/common/BoutonChargement'
import ChampMotDePasse from '@/components/common/ChampMotDePasse'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import authService from '@/services/authService'

const COULEURS_FORCE = {
  0: 'bg-muted',
  1: 'bg-destructive',
  2: 'bg-amber-500',
  3: 'bg-primary',
}

/**
 * Page de réinitialisation du mot de passe (bilingue FR/EN, mobile-first).
 */
function PageReinitialisationMotDePasse() {
  const { jeton: jetonParametre } = useParams()
  const [parametresRecherche] = useSearchParams()
  const jeton = jetonParametre || parametresRecherche.get('token') || ''

  const [nouveauMotDePasse, setNouveauMotDePasse] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreursChamps, setErreursChamps] = useState({})
  const [erreurGlobale, setErreurGlobale] = useState('')
  const [reussi, setReussi] = useState(false)
  const [enCours, setEnCours] = useState(false)

  const { t } = useLangue()
  const toast = useToast()

  const regles = [
    { libelle: t('auth.regle8Caracteres'), valide: nouveauMotDePasse.length >= 8 },
    { libelle: t('auth.regleMajuscule'), valide: /[A-Z]/.test(nouveauMotDePasse) },
    { libelle: t('auth.regleChiffre'), valide: /\d/.test(nouveauMotDePasse) },
  ]
  const nombreReglesValides = regles.filter((r) => r.valide).length
  const pourcentageForce = Math.round((nombreReglesValides / regles.length) * 100)

  function validerFormulaire() {
    const nouvellesErreurs = {}

    if (!nouveauMotDePasse) {
      nouvellesErreurs.nouveauMotDePasse = t('auth.erreurNouveauMdpVide')
    } else if (nombreReglesValides < regles.length) {
      nouvellesErreurs.nouveauMotDePasse = t('auth.erreurCriteresMdp')
    }

    if (!confirmation) {
      nouvellesErreurs.confirmation = t('auth.erreurConfirmationVide')
    } else if (confirmation !== nouveauMotDePasse) {
      nouvellesErreurs.confirmation = t('auth.erreurConfirmationDiff')
    }

    setErreursChamps(nouvellesErreurs)
    return Object.keys(nouvellesErreurs).length === 0
  }

  async function gererSoumission(evenement) {
    evenement.preventDefault()
    setErreurGlobale('')

    if (!validerFormulaire()) return

    setEnCours(true)
    try {
      const reponse = await authService.reinitialiserMotDePasse(jeton, nouveauMotDePasse)
      setReussi(true)
      toast.succes(reponse.message)
    } catch (erreur) {
      setErreurGlobale(erreur.message || t('auth.erreurReinitMdp'))
    } finally {
      setEnCours(false)
    }
  }

  if (!jeton) {
    return (
      <Card className="anim-entree-carte">
        <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Link2Off className="size-6" aria-hidden="true" />
          </div>
          <h2 className="m-0 text-lg font-bold text-foreground">{t('auth.lienInvalideTitre')}</h2>
          <p className="mt-2 mb-5 text-xs text-muted-foreground leading-relaxed">
            {t('auth.lienInvalideDesc')}
          </p>
          <div className="flex w-full flex-col gap-2">
            <Button asChild className="h-11 w-full sm:h-10">
              <Link to="/mot-de-passe-oublie" className="no-underline">
                {t('auth.demanderNouveauLien')}
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 w-full sm:h-10">
              <Link to="/connexion" className="no-underline">
                {t('auth.retourConnexion')}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="anim-entree-carte">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl font-bold tracking-tight">
          {t('auth.nouveauMdpTitre')}
        </CardTitle>
        <CardDescription>{t('auth.nouveauMdpDesc')}</CardDescription>
      </CardHeader>

      <CardContent>
        {reussi ? (
          <div className="anim-apparition-rapide space-y-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t('auth.reinitReussie')}</span>
            </div>
            <Button asChild className="h-11 w-full sm:h-10">
              <Link to="/connexion" className="no-underline">
                {t('auth.allerConnexion')}
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={gererSoumission} noValidate className="space-y-4">
            {erreurGlobale && (
              <div
                role="alert"
                className="anim-secousse flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{erreurGlobale}</span>
              </div>
            )}

            <ChampMotDePasse
              id="reinit-nouveau-mdp"
              libelle={t('auth.nouveauMdpTitre')}
              autoComplete="new-password"
              valeur={nouveauMotDePasse}
              erreur={erreursChamps.nouveauMotDePasse}
              desactive={enCours}
              onChange={(evenement) => {
                setNouveauMotDePasse(evenement.target.value)
                if (erreursChamps.nouveauMotDePasse) {
                  setErreursChamps((actuelles) => ({ ...actuelles, nouveauMotDePasse: '' }))
                }
              }}
            />

            <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    COULEURS_FORCE[nombreReglesValides],
                  )}
                  style={{ width: `${pourcentageForce}%` }}
                />
              </div>
              <ul className="m-0 list-none space-y-1 p-0 text-xs">
                {regles.map((regle) => (
                  <li
                    key={regle.libelle}
                    className={cn(
                      'flex items-center gap-2 transition-colors',
                      regle.valide ? 'font-medium text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {regle.valide ? (
                      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Circle className="size-3.5 shrink-0 opacity-50" aria-hidden="true" />
                    )}
                    {regle.libelle}
                  </li>
                ))}
              </ul>
            </div>

            <ChampMotDePasse
              id="reinit-confirmation-mdp"
              libelle={t('auth.confirmerMdp')}
              autoComplete="new-password"
              valeur={confirmation}
              erreur={erreursChamps.confirmation}
              desactive={enCours}
              onChange={(evenement) => {
                setConfirmation(evenement.target.value)
                if (erreursChamps.confirmation) {
                  setErreursChamps((actuelles) => ({ ...actuelles, confirmation: '' }))
                }
              }}
            />

            <BoutonChargement
              type="submit"
              className="h-11 w-full sm:h-10"
              size="lg"
              chargement={enCours}
            >
              {enCours ? t('commun.enregistrement') : t('auth.enregistrerNouveauMdp')}
            </BoutonChargement>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export default PageReinitialisationMotDePasse
