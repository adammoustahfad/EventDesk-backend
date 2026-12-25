import { useState } from 'react'
import { Languages, Moon, Sun } from 'lucide-react'
import BoutonChargement from '@/components/common/BoutonChargement'
import Carte from '@/components/common/Carte'
import ChampMotDePasse from '@/components/common/ChampMotDePasse'
import EnTetePage from '@/components/common/EnTetePage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useStockageLocal } from '@/hooks/useStockageLocal'
import { useTheme } from '@/hooks/useTheme'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import userService from '@/services/userService'
import { obtenirLibelleRole } from '@/utils/constantes'

const PREFERENCES_NOTIFS_DEFAUT = {
  emailTicketCree: true,
  emailAffectation: true,
  emailChangementStatut: true,
  emailAlerteSla: true,
  tempsReelMercure: true,
}

const OPTIONS_NOTIFICATIONS = [
  { cle: 'tempsReelMercure', id: 'pref-notif-mercure', cleLibelle: 'profil.optMercure' },
  { cle: 'emailAlerteSla', id: 'pref-notif-sla', cleLibelle: 'profil.optSla' },
  { cle: 'emailAffectation', id: 'pref-notif-affectation', cleLibelle: 'profil.optAffectation' },
  { cle: 'emailChangementStatut', id: 'pref-notif-statut', cleLibelle: 'profil.optStatut' },
]

/**
 * Page de profil personnel et préférences (/profil) construite avec shadcn/ui.
 * Permet de modifier ses informations autorisées, son thème (clair/sombre),
 * sa langue d'interface (FR / EN), ses préférences de notification et son mot de passe.
 */
function PageProfil() {
  const { utilisateur, mettreAJourUtilisateurConnecte } = useAuth()
  const { theme, basculerTheme } = useTheme()
  const { langue, changerLangue, t } = useLangue()
  const toast = useToast()

  // Informations personnelles (resynchronisées automatiquement si l'utilisateur actif change)
  const [dernierUtilisateurId, setDernierUtilisateurId] = useState(utilisateur?.id ?? null)
  const [nom, setNom] = useState(utilisateur?.nom ?? '')
  const [telephone, setTelephone] = useState(utilisateur?.telephone ?? '')
  const [departement, setDepartement] = useState(utilisateur?.departement ?? '')
  const [erreurProfil, setErreurProfil] = useState('')
  const [enregistrementProfil, setEnregistrementProfil] = useState(false)

  // Resynchronise les champs du formulaire lorsque le compte actif change
  // (ex. changement de rôle depuis le bandeau de démonstration).
  if ((utilisateur?.id ?? null) !== dernierUtilisateurId) {
    setDernierUtilisateurId(utilisateur?.id ?? null)
    setNom(utilisateur?.nom ?? '')
    setTelephone(utilisateur?.telephone ?? '')
    setDepartement(utilisateur?.departement ?? '')
    setErreurProfil('')
  }

  // Changement de mot de passe
  const [mdpActuel, setMdpActuel] = useState('')
  const [nouveauMdp, setNouveauMdp] = useState('')
  const [confirmationMdp, setConfirmationMdp] = useState('')
  const [erreursMdp, setErreursMdp] = useState({})
  const [enregistrementMdp, setEnregistrementMdp] = useState(false)

  // Préférences de notifications mémorisées localement
  const [prefsNotif, setPrefsNotif] = useStockageLocal(
    'eventdesk-preferences-notifications',
    PREFERENCES_NOTIFS_DEFAUT,
  )

  async function enregistrerInformations(evenement) {
    evenement.preventDefault()
    if (!nom.trim() || nom.trim().length < 2) {
      setErreurProfil(t('profil.errNomCourt'))
      return
    }
    setErreurProfil('')
    setEnregistrementProfil(true)
    try {
      const misAJour = await userService.mettreAJourMonProfil(utilisateur.id, {
        nom,
        telephone,
        departement,
      })
      mettreAJourUtilisateurConnecte({
        nom: misAJour.nom,
        telephone: misAJour.telephone,
        departement: misAJour.departement,
      })
      toast.succes(t('profil.toastProfilMisAJour'))
    } catch (err) {
      toast.erreur(err.message || t('profil.toastErreurProfil'))
    } finally {
      setEnregistrementProfil(false)
    }
  }

  async function enregistrerMotDePasse(evenement) {
    evenement.preventDefault()
    const nouvellesErreurs = {}
    if (!mdpActuel) nouvellesErreurs.mdpActuel = t('profil.errMdpActuel')
    if (!nouveauMdp || nouveauMdp.length < 8) {
      nouvellesErreurs.nouveauMdp = t('profil.errNouveauMdpCourt')
    }
    if (confirmationMdp !== nouveauMdp) {
      nouvellesErreurs.confirmationMdp = t('profil.errConfirmationDiff')
    }
    setErreursMdp(nouvellesErreurs)
    if (Object.keys(nouvellesErreurs).length > 0) return

    setEnregistrementMdp(true)
    try {
      const reponse = await userService.changerMonMotDePasse(mdpActuel, nouveauMdp)
      toast.succes(reponse.message)
      setMdpActuel('')
      setNouveauMdp('')
      setConfirmationMdp('')
    } catch (err) {
      toast.erreur(err.message || t('profil.toastErreurMdp'))
    } finally {
      setEnregistrementMdp(false)
    }
  }

  function basculerThemeAvecRetour() {
    const prochainLibelle =
      theme === 'sombre'
        ? t('commun.themeClair').toLowerCase()
        : t('commun.themeSombre').toLowerCase()
    basculerTheme()
    toast.info(t('commun.themeActive', { theme: prochainLibelle }))
  }

  function selectionnerLangue(nouvelleLangue) {
    if (nouvelleLangue === langue) return
    changerLangue(nouvelleLangue)
    const nomsLangues = { fr: 'Français', en: 'English', ar: 'العربية' }
    toast.info(t('commun.langueChangee', { langue: nomsLangues[nouvelleLangue] ?? 'Français' }))
  }

  function basculerPreferenceNotif(cle) {
    setPrefsNotif((actuelles) => {
      const suivantes = { ...actuelles, [cle]: !actuelles[cle] }
      // Synchronise immédiatement NotificationProvider (ex. activation/coupure Mercure).
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('eventdesk:preferences-notifications'))
      }, 0)
      return suivantes
    })
    toast.info(t('profil.toastPreferenceEnregistree'))
  }

  return (
    <div className="space-y-6">
      <EnTetePage titre={t('profil.titre')} description={t('profil.description')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Profil personnel */}
        <Carte
          titre={t('profil.carteInfos')}
          delai="0ms"
          actions={
            <Badge variant="default">{obtenirLibelleRole(utilisateur?.role, langue)}</Badge>
          }
        >
          <form onSubmit={enregistrerInformations} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profil-nom">{t('profil.nomComplet')}</Label>
              <Input
                id="profil-nom"
                type="text"
                value={nom}
                disabled={enregistrementProfil}
                aria-invalid={Boolean(erreurProfil)}
                onChange={(e) => {
                  setNom(e.target.value)
                  if (erreurProfil) setErreurProfil('')
                }}
              />
              {erreurProfil && (
                <p className="m-0 text-xs font-medium text-destructive">{erreurProfil}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profil-email">{t('profil.adresseEmail')}</Label>
              <Input
                id="profil-email"
                type="email"
                value={utilisateur?.email ?? ''}
                disabled
                readOnly
              />
              <p className="m-0 text-xs text-muted-foreground">{t('profil.emailReadOnlyAide')}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profil-tel">{t('profil.telephone')}</Label>
                <Input
                  id="profil-tel"
                  type="tel"
                  placeholder="+212 6 00 00 00 00"
                  value={telephone}
                  disabled={enregistrementProfil}
                  onChange={(e) => setTelephone(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profil-dept">{t('profil.departement')}</Label>
                <Input
                  id="profil-dept"
                  type="text"
                  placeholder={t('utilisateurs.champDepartementPlaceholder')}
                  value={departement}
                  disabled={enregistrementProfil}
                  onChange={(e) => setDepartement(e.target.value)}
                />
              </div>
            </div>

            <BoutonChargement
              type="submit"
              className="w-full sm:w-auto"
              chargement={enregistrementProfil}
            >
              {enregistrementProfil ? t('commun.enregistrement') : t('profil.enregistrerInfos')}
            </BoutonChargement>
          </form>
        </Carte>

        {/* 2. Apparence, langue et préférences de notification */}
        <div className="space-y-6">
          <Carte titre={t('profil.carteApparence')} delai="60ms">
            <div className="space-y-4">
              {/* Thème clair / sombre */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    {t('profil.themeLabel')}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {theme === 'sombre'
                      ? t('profil.modeActuelSombre')
                      : t('profil.modeActuelClair')}
                  </div>
                </div>
                <Button type="button" variant="outline" onClick={basculerThemeAvecRetour}>
                  {theme === 'sombre' ? (
                    <Sun className="size-4" aria-hidden="true" />
                  ) : (
                    <Moon className="size-4" aria-hidden="true" />
                  )}
                  {theme === 'sombre'
                    ? t('profil.passerThemeClair')
                    : t('profil.passerThemeSombre')}
                </Button>
              </div>

              <Separator />

              {/* Langue de l'interface (FR / EN / AR) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Languages className="size-4 text-primary" aria-hidden="true" />
                    {t('profil.langueLabel')}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {t('profil.langueDesc')}
                  </div>
                </div>

                <div
                  role="group"
                  aria-label={t('profil.langueLabel')}
                  className="inline-flex flex-wrap items-center rounded-xl border border-border bg-muted/40 p-1"
                >
                  {[
                    { code: 'fr', sigle: 'FR', nom: t('commun.langueFr') },
                    { code: 'en', sigle: 'EN', nom: t('commun.langueEn') },
                    { code: 'ar', sigle: 'AR', nom: t('commun.langueAr') },
                  ].map((item) => {
                    const estActive = langue === item.code
                    return (
                      <button
                        key={item.code}
                        type="button"
                        aria-pressed={estActive}
                        onClick={() => selectionnerLangue(item.code)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border-0 px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          estActive
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'bg-transparent text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <span className="font-mono text-[10px] opacity-85">{item.sigle}</span>
                        <span>{item.nom}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </Carte>

          <Carte titre={t('profil.carteNotifications')} delai="100ms">
            <div className="divide-y divide-border">
              {OPTIONS_NOTIFICATIONS.map((option) => (
                <div
                  key={option.cle}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Label
                    htmlFor={option.id}
                    className="cursor-pointer text-xs font-normal text-foreground"
                  >
                    {t(option.cleLibelle)}
                  </Label>
                  <Switch
                    id={option.id}
                    checked={prefsNotif[option.cle]}
                    onCheckedChange={() => basculerPreferenceNotif(option.cle)}
                  />
                </div>
              ))}
            </div>
          </Carte>
        </div>
      </div>

      {/* 3. Sécurité — Modification du mot de passe */}
      <Carte titre={t('profil.carteSecurite')} delai="140ms">
        <form onSubmit={enregistrerMotDePasse} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <ChampMotDePasse
              id="profil-mdp-actuel"
              libelle={t('profil.mdpActuel')}
              valeur={mdpActuel}
              erreur={erreursMdp.mdpActuel}
              desactive={enregistrementMdp}
              onChange={(e) => {
                setMdpActuel(e.target.value)
                if (erreursMdp.mdpActuel) setErreursMdp((act) => ({ ...act, mdpActuel: '' }))
              }}
            />
            <ChampMotDePasse
              id="profil-mdp-nouveau"
              libelle={t('profil.nouveauMdp')}
              autoComplete="new-password"
              valeur={nouveauMdp}
              erreur={erreursMdp.nouveauMdp}
              desactive={enregistrementMdp}
              onChange={(e) => {
                setNouveauMdp(e.target.value)
                if (erreursMdp.nouveauMdp) setErreursMdp((act) => ({ ...act, nouveauMdp: '' }))
              }}
            />
            <ChampMotDePasse
              id="profil-mdp-confirm"
              libelle={t('profil.confirmerNouveauMdp')}
              autoComplete="new-password"
              valeur={confirmationMdp}
              erreur={erreursMdp.confirmationMdp}
              desactive={enregistrementMdp}
              onChange={(e) => {
                setConfirmationMdp(e.target.value)
                if (erreursMdp.confirmationMdp) {
                  setErreursMdp((act) => ({ ...act, confirmationMdp: '' }))
                }
              }}
            />
          </div>

          <BoutonChargement
            type="submit"
            variant="outline"
            className="w-full sm:w-auto"
            chargement={enregistrementMdp}
          >
            {enregistrementMdp ? t('profil.miseAJourEnCours') : t('profil.mettreAJourMdp')}
          </BoutonChargement>
        </form>
      </Carte>
    </div>
  )
}

export default PageProfil
