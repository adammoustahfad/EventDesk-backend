import { useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, FlaskConical, RotateCcw } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import BoutonChargement from '@/components/common/BoutonChargement'
import Carte from '@/components/common/Carte'
import EnTetePage from '@/components/common/EnTetePage'
import Squelette from '@/components/common/Squelette'
import TableauAnime from '@/components/common/TableauAnime'
import TimelineWorkflow from '@/components/dashboard/TimelineWorkflow'
import BadgePriorite from '@/components/tickets/BadgePriorite'
import BadgeStatutTicket from '@/components/tickets/BadgeStatutTicket'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { TableCell } from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import parametreService, { PARAMETRES_SLA_DEFAUT } from '@/services/parametreService'
import { MODE_DEMONSTRATION } from '@/utils/configuration'
import { PRIORITES, obtenirLibellePriorite, obtenirLibelleRole } from '@/utils/constantes'
import { peutConfigurerParametres } from '@/utils/permissions'
import { TRANSITIONS_WORKFLOW, traduireTransitionWorkflow } from '@/utils/workflow'

const ORDRE_PRIORITES = [
  PRIORITES.CRITIQUE,
  PRIORITES.HAUTE,
  PRIORITES.MOYENNE,
  PRIORITES.BASSE,
]

/**
 * Page d'administration des paramètres SLA et workflow (/parametres).
 * Réservée exclusivement au rôle Administrateur (cahier des charges §2).
 */
function PageParametresSla() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const autoriseAdmin = peutConfigurerParametres(utilisateur)

  const colonnesWorkflow = [
    { cle: 'transition', libelle: t('parametres.colTransition') },
    { cle: 'action', libelle: t('parametres.colAction') },
    { cle: 'roles', libelle: t('parametres.colRoles') },
    { cle: 'confirmation', libelle: t('parametres.colValidation') },
  ]

  const transitionsTraduites = TRANSITIONS_WORKFLOW.map((item) =>
    traduireTransitionWorkflow(item, langue),
  )

  const [parametres, setParametres] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [enregistrement, setEnregistrement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [erreurValidation, setErreurValidation] = useState('')

  useEffect(() => {
    if (!autoriseAdmin) return undefined
    let composantActif = true

    async function chargerParametres() {
      setChargement(true)
      setErreur('')
      try {
        const donnees = await parametreService.recupererParametres()
        if (composantActif) setParametres(donnees)
      } catch (err) {
        if (composantActif) setErreur(err.message || t('parametres.erreurChargement'))
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerParametres()
    return () => {
      composantActif = false
    }
  }, [autoriseAdmin, t])

  function modifierDelai(priorite, valeurBrute) {
    const nombre = Number(valeurBrute)
    setParametres((actuels) => ({
      ...actuels,
      delaisHeures: {
        ...actuels.delaisHeures,
        [priorite]: Number.isNaN(nombre) ? 0 : nombre,
      },
    }))
    setErreurValidation('')
  }

  function validerParametres() {
    const d = parametres.delaisHeures
    for (const priorite of ORDRE_PRIORITES) {
      if (!d[priorite] || d[priorite] <= 0) {
        setErreurValidation(t('parametres.errDelaiPositif'))
        return false
      }
    }

    if (
      d[PRIORITES.CRITIQUE] > d[PRIORITES.HAUTE] ||
      d[PRIORITES.HAUTE] > d[PRIORITES.MOYENNE] ||
      d[PRIORITES.MOYENNE] > d[PRIORITES.BASSE]
    ) {
      setErreurValidation(t('parametres.errOrdreDelais'))
      return false
    }

    setErreurValidation('')
    return true
  }

  async function gererEnregistrement(evenement) {
    evenement.preventDefault()
    if (!validerParametres()) return

    setEnregistrement(true)
    try {
      const sauvegardes = await parametreService.enregistrerParametres(parametres)
      setParametres(sauvegardes)
      toast.succes(t('parametres.toastEnregistres'))
    } catch (err) {
      toast.erreur(err.message || t('parametres.erreurEnregistrement'))
    } finally {
      setEnregistrement(false)
    }
  }

  function reinitialiserValeursCahierDesCharges() {
    setParametres({
      ...PARAMETRES_SLA_DEFAUT,
      delaisHeures: { ...PARAMETRES_SLA_DEFAUT.delaisHeures },
    })
    setErreurValidation('')
    toast.info(t('parametres.toastRestaures'))
  }

  if (!autoriseAdmin) {
    return <Navigate to="/acces-refuse" replace state={{ cheminRefuse: '/parametres' }} />
  }

  if (chargement || !parametres) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="space-y-2">
          <Squelette largeur="30%" hauteur="1.75rem" />
          <Squelette largeur="55%" hauteur="1rem" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Carte>
            <Squelette largeur="45%" hauteur="1.25rem" className="mb-4" />
            <Squelette hauteur="180px" />
          </Carte>
          <Carte>
            <Squelette largeur="45%" hauteur="1.25rem" className="mb-4" />
            <Squelette hauteur="180px" />
          </Carte>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <EnTetePage titre={t('parametres.titre')} description={t('parametres.description')}>
        <Button
          type="button"
          variant="outline"
          disabled={enregistrement}
          onClick={reinitialiserValeursCahierDesCharges}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {t('parametres.valeursDefautBtn')}
        </Button>
      </EnTetePage>

      {MODE_DEMONSTRATION && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="default" dot>
            <FlaskConical className="size-3" aria-hidden="true" />
            {t('commun.modeDemonstration')}
          </Badge>
          <span>{t('parametres.noticeDemo')}</span>
        </div>
      )}

      {erreur && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{erreur}</span>
        </div>
      )}

      {/* 1. Formulaire de configuration SLA et alertes */}
      <form onSubmit={gererEnregistrement} noValidate className="mb-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Carte titre={t('parametres.carteDelais')} delai="40ms">
            {erreurValidation && (
              <div
                role="alert"
                className="anim-secousse mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{erreurValidation}</span>
              </div>
            )}

            <div className="mt-2 divide-y divide-border">
              {ORDRE_PRIORITES.map((priorite) => (
                <div
                  key={priorite}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <BadgePriorite priorite={priorite} />
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`sla-${priorite}`} className="sr-only">
                      {t('parametres.delaiLabelSr', {
                        priorite: obtenirLibellePriorite(priorite, langue),
                      })}
                    </Label>
                    <Input
                      id={`sla-${priorite}`}
                      type="number"
                      min={1}
                      max={720}
                      className="h-8 w-24 text-end tabular-nums"
                      value={parametres.delaisHeures[priorite]}
                      disabled={enregistrement}
                      onChange={(e) => modifierDelai(priorite, e.target.value)}
                    />
                    <span className="text-xs text-muted-foreground">{t('commun.heures')}</span>
                  </div>
                </div>
              ))}
            </div>
          </Carte>

          <Carte titre={t('parametres.carteAlertes')} delai="80ms">
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <Label htmlFor="seuil-alerte">{t('parametres.seuilAlerte')}</Label>
                  <strong className="font-semibold text-primary tabular-nums">
                    {t('parametres.seuilValeur', { pourcent: parametres.seuilAlertePourcent })}
                  </strong>
                </div>
                <input
                  id="seuil-alerte"
                  type="range"
                  min={50}
                  max={95}
                  step={5}
                  value={parametres.seuilAlertePourcent}
                  disabled={enregistrement}
                  onChange={(e) =>
                    setParametres((p) => ({ ...p, seuilAlertePourcent: Number(e.target.value) }))
                  }
                  className="h-2 w-full cursor-pointer accent-primary"
                />
              </div>

              <div className="divide-y divide-border/70 rounded-xl bg-muted/30 px-3.5 ring-1 ring-inset ring-border/70">
                <div className="flex items-center justify-between gap-3 py-3">
                  <Label
                    htmlFor="opt-email-sla"
                    className="cursor-pointer text-xs font-normal text-foreground"
                  >
                    {t('parametres.optEmailSla')}
                  </Label>
                  <Switch
                    id="opt-email-sla"
                    checked={parametres.alerteEmailDepassement}
                    disabled={enregistrement}
                    onCheckedChange={(etat) =>
                      setParametres((p) => ({ ...p, alerteEmailDepassement: etat }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <Label
                    htmlFor="opt-mercure-sla"
                    className="cursor-pointer text-xs font-normal text-foreground"
                  >
                    {t('parametres.optMercureSla')}
                  </Label>
                  <Switch
                    id="opt-mercure-sla"
                    checked={parametres.alerteTempsReelMercure}
                    disabled={enregistrement}
                    onCheckedChange={(etat) =>
                      setParametres((p) => ({ ...p, alerteTempsReelMercure: etat }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <Label
                    htmlFor="opt-motif-reouverture"
                    className="cursor-pointer text-xs font-normal text-foreground"
                  >
                    {t('parametres.optMotifReouverture')}
                  </Label>
                  <Switch
                    id="opt-motif-reouverture"
                    checked={parametres.motifObligatoireReouverture}
                    disabled={enregistrement}
                    onCheckedChange={(etat) =>
                      setParametres((p) => ({ ...p, motifObligatoireReouverture: etat }))
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <BoutonChargement type="submit" chargement={enregistrement}>
                  {enregistrement ? t('commun.enregistrement') : t('parametres.enregistrerBtn')}
                </BoutonChargement>
              </div>
            </div>
          </Carte>
        </div>
      </form>

      {/* 2. Aperçu visuel et matrice des transitions du workflow */}
      <TimelineWorkflow titre={t('parametres.timelineTitre')} delai="120ms" />

      <Carte titre={t('parametres.matriceTitre')} delai="160ms">
        <TableauAnime
          colonnes={colonnesWorkflow}
          lignes={transitionsTraduites}
          cleLigne={(item) => item.cle}
          rendreLigne={(transition) => (
            <>
              <TableCell className="whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  <BadgeStatutTicket statut={transition.depuis} />
                  <ArrowRight
                    className="size-3.5 text-muted-foreground rtl:rotate-180"
                    aria-hidden="true"
                  />
                  <BadgeStatutTicket statut={transition.vers} />
                </span>
              </TableCell>
              <TableCell className="min-w-[200px]">
                <div className="text-xs font-semibold text-foreground">{transition.libelle}</div>
                <div className="text-xs text-muted-foreground">{transition.description}</div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {transition.rolesAutorises.map((role) => (
                    <Badge key={role} variant="secondary">
                      {obtenirLibelleRole(role, langue)}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell className="whitespace-nowrap text-xs">
                {transition.demanderConfirmation ? (
                  <Badge variant="warning">{t('parametres.confirmationRequise')}</Badge>
                ) : (
                  <span className="text-muted-foreground">{t('parametres.directe')}</span>
                )}
              </TableCell>
            </>
          )}
        />
      </Carte>
    </div>
  )
}

export default PageParametresSla
