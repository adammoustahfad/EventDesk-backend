import { useState } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, FlaskConical } from 'lucide-react'
import { Link } from 'react-router-dom'
import BoutonChargement from '@/components/common/BoutonChargement'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLangue } from '@/hooks/useLangue'
import authService from '@/services/authService'
import { MODE_DEMONSTRATION } from '@/utils/configuration'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Page de demande de récupération du mot de passe (bilingue FR/EN, mobile-first).
 */
function PageMotDePasseOublie() {
  const { t } = useLangue()
  const [email, setEmail] = useState('')
  const [erreurChamp, setErreurChamp] = useState('')
  const [erreurGlobale, setErreurGlobale] = useState('')
  const [resultat, setResultat] = useState(null)
  const [enCours, setEnCours] = useState(false)

  async function gererSoumission(evenement) {
    evenement.preventDefault()
    setErreurGlobale('')

    if (!email.trim()) {
      setErreurChamp(t('auth.erreurEmailVide'))
      return
    }
    if (!REGEX_EMAIL.test(email.trim())) {
      setErreurChamp(t('auth.erreurEmailFormat'))
      return
    }

    setErreurChamp('')
    setEnCours(true)

    try {
      const reponse = await authService.demanderReinitialisationMotDePasse(email)
      setResultat(reponse)
    } catch (erreur) {
      setErreurGlobale(erreur.message || t('auth.erreurEnvoiDemande'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Card className="anim-entree-carte">
      <CardHeader className="space-y-2">
        <Link
          to="/connexion"
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground no-underline transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
          {t('auth.retourConnexion')}
        </Link>
        <CardTitle className="text-xl font-bold tracking-tight">
          {t('auth.motDePasseOublieTitre')}
        </CardTitle>
        <CardDescription>{t('auth.motDePasseOublieDesc')}</CardDescription>
      </CardHeader>

      <CardContent>
        {resultat ? (
          <div className="anim-apparition-rapide space-y-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-foreground"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{resultat.message}</span>
            </div>

            {MODE_DEMONSTRATION && resultat.jetonDemonstration && (
              <div
                role="note"
                className="space-y-2.5 rounded-lg border border-border bg-muted/40 p-3.5 text-xs"
              >
                <div className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <FlaskConical className="size-3.5 text-primary" aria-hidden="true" />
                  {t('auth.simulationDemoTitre')}
                </div>
                <p className="m-0 text-muted-foreground">{t('auth.simulationDemoTexte')}</p>
                <Button asChild variant="outline" size="sm">
                  <Link
                    to={`/reinitialisation-mot-de-passe?token=${encodeURIComponent(resultat.jetonDemonstration)}`}
                    className="no-underline"
                  >
                    {t('auth.ouvrirLienReinit')}
                  </Link>
                </Button>
              </div>
            )}

            <Button asChild className="h-11 w-full sm:h-10">
              <Link to="/connexion" className="no-underline">
                {t('auth.revenirConnexion')}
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

            <div className="space-y-1.5">
              <Label htmlFor="recuperation-email">{t('auth.adresseEmail')}</Label>
              <Input
                id="recuperation-email"
                type="email"
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="email"
                value={email}
                disabled={enCours}
                aria-invalid={Boolean(erreurChamp)}
                className="h-10.5 sm:h-9"
                onChange={(evenement) => {
                  setEmail(evenement.target.value)
                  if (erreurChamp) setErreurChamp('')
                }}
              />
              {erreurChamp && (
                <p className="anim-apparition-rapide m-0 text-xs font-medium text-destructive">
                  {erreurChamp}
                </p>
              )}
            </div>

            <BoutonChargement
              type="submit"
              className="h-11 w-full sm:h-10"
              size="lg"
              chargement={enCours}
            >
              {enCours ? t('auth.envoiEnCours') : t('auth.envoyerLienReinit')}
            </BoutonChargement>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export default PageMotDePasseOublie
