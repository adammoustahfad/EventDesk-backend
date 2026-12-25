import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  FlaskConical,
  SlidersHorizontal,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EnTeteImpression from '@/components/common/EnTeteImpression'
import EnTetePage from '@/components/common/EnTetePage'
import FiltrePeriode from '@/components/dashboard/FiltrePeriode'
import GraphiqueChargeTechniciens from '@/components/dashboard/GraphiqueChargeTechniciens'
import GraphiqueEvolution from '@/components/dashboard/GraphiqueEvolution'
import GraphiquePriorites from '@/components/dashboard/GraphiquePriorites'
import GraphiqueSla from '@/components/dashboard/GraphiqueSla'
import GraphiqueStatuts from '@/components/dashboard/GraphiqueStatuts'
import GrilleKpisRole from '@/components/dashboard/GrilleKpisRole'
import SqueletteDashboard from '@/components/dashboard/SqueletteDashboard'
import TableauTicketsRecents from '@/components/dashboard/TableauTicketsRecents'
import TimelineWorkflow from '@/components/dashboard/TimelineWorkflow'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import { obtenirLocalePourLangue } from '@/i18n/traduction'
import dashboardService from '@/services/dashboardService'
import eventService from '@/services/eventService'
import { MODE_DEMONSTRATION } from '@/utils/configuration'
import { ROLES } from '@/utils/constantes'
import { formaterMttr, telechargerCsvStatistiques } from '@/utils/statistiques'

const CLES_ENTETES_PAR_ROLE = {
  [ROLES.CLIENT]: { titre: 'dashboard.clientTitre', description: 'dashboard.clientDesc' },
  [ROLES.TECHNICIEN]: {
    titre: 'dashboard.technicienTitre',
    description: 'dashboard.technicienDesc',
  },
  [ROLES.ORGANISATEUR]: {
    titre: 'dashboard.organisateurTitre',
    description: 'dashboard.organisateurDesc',
  },
  [ROLES.ADMINISTRATEUR]: { titre: 'dashboard.adminTitre', description: 'dashboard.adminDesc' },
}

const CLES_PERIODES = {
  '7j': 'dashboard.periode7j',
  '30j': 'dashboard.periode30j',
  '90j': 'dashboard.periode90j',
}

/**
 * Raccourcis rapides d'administration à ombres douces interactives.
 */
function RaccourcisAdministrateur() {
  const { t } = useLangue()

  return (
    <div className="no-print grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
      <Link
        to="/utilisateurs"
        className="surface-carte-interactive group flex items-center gap-4 rounded-2xl p-4 no-underline sm:p-5"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Users className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">
            {t('dashboard.raccourciUsersTitre')}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {t('dashboard.raccourciUsersDesc')}
          </div>
        </div>
        <ArrowRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary rtl:rotate-180 rtl:group-hover:-translate-x-1"
          aria-hidden="true"
        />
      </Link>

      <Link
        to="/parametres"
        className="surface-carte-interactive group flex items-center gap-4 rounded-2xl p-4 no-underline sm:p-5"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 ring-1 ring-inset ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300">
          <SlidersHorizontal className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-foreground">
            {t('dashboard.raccourciSlaTitre')}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {t('dashboard.raccourciSlaDesc')}
          </div>
        </div>
        <ArrowRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary rtl:rotate-180 rtl:group-hover:-translate-x-1"
          aria-hidden="true"
        />
      </Link>
    </div>
  )
}

/**
 * Page principale du tableau de bord analytique, adaptée dynamiquement au rôle connecté,
 * filtrable par période (7 j, 30 j, 90 j) et par événement (hors ROLE_TECHNICIEN),
 * avec KPIs comparatifs cliquables, graphiques drill-down et export CSV/PDF.
 */
function PageTableauDeBord() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const role = utilisateur?.role ?? ROLES.CLIENT

  const estClient = role === ROLES.CLIENT
  const estTechnicien = role === ROLES.TECHNICIEN
  const estPilote = role === ROLES.ORGANISATEUR || role === ROLES.ADMINISTRATEUR
  const peutFiltrerEvenement = !estTechnicien

  const [periode, setPeriode] = useState('30j')
  const [evenementId, setEvenementId] = useState('TOUS')
  const [evenements, setEvenements] = useState([])
  const [donnees, setDonnees] = useState(null)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [cleActualisation, setCleActualisation] = useState(0)
  const [heureActualisation, setHeureActualisation] = useState('')
  const [dateImpression, setDateImpression] = useState('')

  useEffect(() => {
    const preparerImpression = () => setDateImpression(new Date().toISOString())
    window.addEventListener('beforeprint', preparerImpression)
    return () => window.removeEventListener('beforeprint', preparerImpression)
  }, [])

  // Charge la liste des événements actifs (jamais appelé pour ROLE_TECHNICIEN — ISSUE-01).
  useEffect(() => {
    if (!peutFiltrerEvenement) {
      return undefined
    }

    let composantActif = true
    async function chargerEvenements() {
      try {
        const liste = await eventService.recupererEvenements(utilisateur)
        if (composantActif) {
          setEvenements(liste.filter((evt) => !evt.archive))
        }
      } catch {
        if (composantActif) setEvenements([])
      }
    }

    chargerEvenements()
    return () => {
      composantActif = false
    }
  }, [peutFiltrerEvenement, utilisateur])

  useEffect(() => {
    let composantActif = true

    async function chargerStatistiques() {
      setChargement(true)
      setErreur('')
      try {
        const filtreEvt = peutFiltrerEvenement ? evenementId : 'TOUS'
        const resultat = await dashboardService.recupererStatistiques(
          role,
          periode,
          filtreEvt,
          langue,
        )
        if (composantActif) {
          setDonnees(resultat)
          const horaire = new Intl.DateTimeFormat(obtenirLocalePourLangue(langue), {
            hour: '2-digit',
            minute: '2-digit',
          }).format(new Date())
          setHeureActualisation(horaire)
        }
      } catch (err) {
        if (composantActif) {
          setErreur(err.message || t('dashboard.erreurChargement'))
        }
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerStatistiques()
    return () => {
      composantActif = false
    }
  }, [role, periode, evenementId, peutFiltrerEvenement, cleActualisation, langue, t])

  const relancerChargement = useCallback(() => {
    setCleActualisation((n) => n + 1)
  }, [])

  const evenementsDisponibles = peutFiltrerEvenement ? evenements : []
  const evenementFiltreActif = peutFiltrerEvenement ? evenementId : 'TOUS'
  const evenementSelectionne = evenementsDisponibles.find(
    (evt) => String(evt.id) === String(evenementFiltreActif),
  )
  const libelleEvenementActif = evenementSelectionne?.titre ?? t('dashboard.tousEvenements')
  const libellePeriodeActive = t(CLES_PERIODES[periode] ?? 'dashboard.periode30j')

  const exporterStatistiquesCsv = useCallback(() => {
    if (!donnees) return
    telechargerCsvStatistiques(donnees, {
      periodeLibelle: libellePeriodeActive,
      evenementLibelle: libelleEvenementActif,
      langue,
    })
    toast.succes(t('dashboard.toastExportStatsSucces'))
  }, [donnees, libellePeriodeActive, libelleEvenementActif, langue, toast, t])

  const imprimerStatistiquesPdf = useCallback(() => {
    setDateImpression(new Date().toISOString())
    window.setTimeout(() => window.print(), 40)
  }, [])

  const enteteCles = CLES_ENTETES_PAR_ROLE[role] ?? CLES_ENTETES_PAR_ROLE[ROLES.CLIENT]

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* En-tête éditorial réservé à l'impression PDF (@media print) */}
      <EnTeteImpression
        titre={t('dashboard.rapportStatsTitre')}
        dateGeneration={dateImpression}
        resume={
          donnees?.indicateurs
            ? `${t('dashboard.rapportStatsResume', {
                periode: libellePeriodeActive,
                evenement: libelleEvenementActif,
              })} · SLA : ${donnees.indicateurs.tauxRespectSla} % · MTTR : ${formaterMttr(donnees.indicateurs.mttrMinutes, langue)}`
            : t('dashboard.rapportStatsResume', {
                periode: libellePeriodeActive,
                evenement: libelleEvenementActif,
              })
        }
      />

      <div className="no-print">
        <EnTetePage titre={t(enteteCles.titre)} description={t(enteteCles.description)}>
          <FiltrePeriode
            periode={periode}
            chargement={chargement}
            evenementId={evenementFiltreActif}
            evenements={evenementsDisponibles}
            afficherFiltreEvenement={peutFiltrerEvenement}
            onChangerEvenement={setEvenementId}
            derniereActualisation={heureActualisation}
            onChangerPeriode={setPeriode}
            onActualiser={relancerChargement}
            peutExporter={estPilote}
            onExporterCsv={exporterStatistiquesCsv}
            onImprimerPdf={imprimerStatistiquesPdf}
          />
        </EnTetePage>
      </div>

      {MODE_DEMONSTRATION && (
        <div className="no-print flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="default" dot>
            <FlaskConical className="size-3" aria-hidden="true" />
            {t('commun.donneesFictives')}
          </Badge>
          <span>{t('dashboard.noticeDemo')}</span>
        </div>
      )}

      {erreur && (
        <Carte>
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {erreur}
            </span>
            <Button type="button" variant="destructive" size="sm" onClick={relancerChargement}>
              {t('commun.reessayer')}
            </Button>
          </div>
        </Carte>
      )}

      {chargement || !donnees ? (
        !erreur && <SqueletteDashboard />
      ) : (
        <div className="space-y-6 sm:space-y-7">
          <GrilleKpisRole
            role={role}
            indicateurs={donnees.indicateurs}
            periodePrecedente={donnees.periodePrecedente}
            evenementId={evenementFiltreActif}
          />

          {role === ROLES.ADMINISTRATEUR && <RaccourcisAdministrateur />}

          <TimelineWorkflow
            volumesParStatut={donnees.parStatut}
            titre={estClient ? t('dashboard.timelineClient') : t('dashboard.timelineGlobal')}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <GraphiqueEvolution
                evolution={donnees.evolution}
                titre={
                  estClient ? t('dashboard.evolutionTitreClient') : t('dashboard.evolutionTitre')
                }
              />
            </div>
            <div className="lg:col-span-5">
              <GraphiqueStatuts
                parStatut={donnees.parStatut}
                evenementId={evenementFiltreActif}
                titre={estClient ? t('dashboard.statutsTitreClient') : t('dashboard.statutsTitre')}
              />
            </div>
          </div>

          {(estTechnicien || estPilote) && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <GraphiquePriorites
                parPriorite={donnees.parPriorite}
                evenementId={evenementFiltreActif}
                titre={
                  estTechnicien
                    ? t('dashboard.prioritesTitreTechnicien')
                    : t('dashboard.prioritesTitre')
                }
              />
              <GraphiqueSla
                slaParPriorite={donnees.slaParPriorite}
                tauxGlobal={donnees.indicateurs.tauxRespectSla}
                evenementId={evenementFiltreActif}
                titre={
                  estTechnicien ? t('dashboard.slaTitreTechnicien') : t('dashboard.slaTitre')
                }
              />
            </div>
          )}

          {estPilote && (
            <GraphiqueChargeTechniciens chargeTechniciens={donnees.chargeTechniciens} />
          )}

          <TableauTicketsRecents
            tickets={donnees.ticketsRecents}
            titre={
              estClient
                ? t('dashboard.recentsTitreClient')
                : estTechnicien
                  ? t('dashboard.recentsTitreTechnicien')
                  : t('dashboard.recentsTitreDefaut')
            }
          />
        </div>
      )}
    </div>
  )
}

export default PageTableauDeBord
