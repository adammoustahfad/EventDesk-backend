import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Archive,
  CalendarDays,
  CalendarPlus,
  CalendarX2,
  Pencil,
  Plus,
  Printer,
  Radio,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EnTeteImpression from '@/components/common/EnTeteImpression'
import EnTetePage from '@/components/common/EnTetePage'
import EtatVide from '@/components/common/EtatVide'
import ModaleConfirmation from '@/components/common/ModaleConfirmation'
import Pagination from '@/components/common/Pagination'
import SqueletteListe from '@/components/common/SqueletteListe'
import TableauAnime from '@/components/common/TableauAnime'
import CarteStatistique from '@/components/dashboard/CarteStatistique'
import BadgeStatutEvenement from '@/components/events/BadgeStatutEvenement'
import BarreFiltresEvenements from '@/components/events/BarreFiltresEvenements'
import CarteEvenement from '@/components/events/CarteEvenement'
import FormulaireEvenement from '@/components/events/FormulaireEvenement'
import VueCalendrierEvenements from '@/components/events/VueCalendrierEvenements'
import { Button } from '@/components/ui/button'
import { TableCell } from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { useLangue } from '@/hooks/useLangue'
import { usePaginationUrl } from '@/hooks/usePaginationUrl'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import eventService from '@/services/eventService'
import { determinerStatutEvenement, formaterPlageDates } from '@/utils/formatDate'
import { peutGererEvenements } from '@/utils/permissions'

const ELEMENTS_PAR_PAGE = 6

/**
 * Page de gestion des événements (design shadcn/ui) :
 * - Consultation, recherche, filtres (calendrier, archivage) et tri.
 * - Bascule entre affichage en cartes, tableau animé et calendrier mensuel.
 * - Création, modification et archivage réservés à l'Organisateur et à l'Administrateur.
 */
function PageEvenements() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const [parametresUrl, setParametresUrl] = useSearchParams()
  const peutGerer = peutGererEvenements(utilisateur)
  const ouvrirCreationUrl = parametresUrl.get('creer') === '1'

  const colonnesTableau = useMemo(
    () => [
      { cle: 'titre', libelle: t('evenements.colEvenement') },
      { cle: 'dates', libelle: t('evenements.colDates') },
      { cle: 'lieu', libelle: t('evenements.colLieu') },
      { cle: 'organisateur', libelle: t('evenements.colOrganisateur') },
      { cle: 'statut', libelle: t('evenements.colStatut') },
      { cle: 'actions', libelle: t('evenements.colActions'), className: 'text-end' },
    ],
    [t],
  )

  const [listeEvenements, setListeEvenements] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [cleActualisation, setCleActualisation] = useState(0)

  // Filtres et pagination synchronisée URL (recherche stabilisée par debounce)
  const [recherche, setRecherche] = useState('')
  const rechercheDifferee = useDebounce(recherche, 200)
  const [filtreStatut, setFiltreStatut] = useState('TOUS')
  const [filtreArchive, setFiltreArchive] = useState('ACTIFS')
  const [tri, setTri] = useState('DATE_DESC')
  const [modeAffichage, setModeAffichage] = useState('cartes')
  const [modeImpression, setModeImpression] = useState(false)
  const [dateImpression, setDateImpression] = useState('')
  const refListeEvenements = useRef(null)

  // Modales (création/édition et confirmation d'archivage)
  const [formulaireOuvert, setFormulaireOuvert] = useState(() => ouvrirCreationUrl && peutGerer)
  const [dernierCreerUrl, setDernierCreerUrl] = useState(ouvrirCreationUrl)
  const [evenementEnEdition, setEvenementEnEdition] = useState(null)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)
  const [evenementAArchiver, setEvenementAArchiver] = useState(null)
  const [archivageEnCours, setArchivageEnCours] = useState(false)

  // Ouvre la modale de création si le bouton rapide du Header navigue vers /evenements?creer=1.
  if (ouvrirCreationUrl !== dernierCreerUrl) {
    setDernierCreerUrl(ouvrirCreationUrl)
    if (ouvrirCreationUrl && peutGerer) {
      setEvenementEnEdition(null)
      setFormulaireOuvert(true)
    }
  }

  useEffect(() => {
    let composantActif = true

    async function chargerEvenements() {
      setChargement(true)
      setErreur('')
      try {
        const donnees = await eventService.recupererEvenements(utilisateur)
        if (composantActif) setListeEvenements(donnees)
      } catch (err) {
        if (composantActif) setErreur(err.message || t('evenements.erreurChargement'))
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerEvenements()
    return () => {
      composantActif = false
    }
  }, [cleActualisation, utilisateur, t])

  // Compteurs globaux de synthèse affichés en haut de page.
  const compteurs = useMemo(() => {
    let actifs = 0
    let enCours = 0
    let aVenir = 0
    let archives = 0

    listeEvenements.forEach((evt) => {
      const statut = determinerStatutEvenement(evt)
      if (statut === 'ARCHIVE') {
        archives += 1
      } else {
        actifs += 1
        if (statut === 'EN_COURS') enCours += 1
        if (statut === 'A_VENIR') aVenir += 1
      }
    })
    return { actifs, enCours, aVenir, archives }
  }, [listeEvenements])

  // Applique recherche (debounced), filtres et tri sur la liste chargée.
  const evenementsFiltres = useMemo(() => {
    const terme = rechercheDifferee.trim().toLowerCase()

    const resultat = listeEvenements.filter((evt) => {
      // Un client ne consulte que les événements actifs (où un ticket peut être créé).
      const etatArchiveEffectif = peutGerer ? filtreArchive : 'ACTIFS'
      if (etatArchiveEffectif === 'ACTIFS' && evt.archive) return false
      if (etatArchiveEffectif === 'ARCHIVES' && !evt.archive) return false

      if (filtreStatut !== 'TOUS' && determinerStatutEvenement(evt) !== filtreStatut) {
        return false
      }

      if (terme) {
        const texteRecherche = `${evt.titre} ${evt.lieu} ${evt.description} ${evt.organisateurNom}`.toLowerCase()
        if (!texteRecherche.includes(terme)) return false
      }

      return true
    })

    resultat.sort((a, b) => {
      if (tri === 'TITRE_ASC') return a.titre.localeCompare(b.titre, 'fr')
      const dateA = new Date(a.dateDebut).getTime()
      const dateB = new Date(b.dateDebut).getTime()
      return tri === 'DATE_ASC' ? dateA - dateB : dateB - dateA
    })

    return resultat
  }, [listeEvenements, rechercheDifferee, filtreStatut, filtreArchive, tri, peutGerer])

  const pagination = usePaginationUrl({
    totalElements: evenementsFiltres.length,
    parPageDefaut: ELEMENTS_PAR_PAGE,
    refConteneur: refListeEvenements,
  })
  const { reinitialiserPage } = pagination

  const evenementsPage = evenementsFiltres.slice(pagination.debutIndex, pagination.finIndex)

  const filtresActifs =
    recherche.trim() !== '' ||
    filtreStatut !== 'TOUS' ||
    (peutGerer && filtreArchive !== 'ACTIFS')

  useEffect(() => {
    const activerImpression = () => {
      setDateImpression(new Date().toISOString())
      setModeImpression(true)
    }
    const desactiverImpression = () => setModeImpression(false)
    window.addEventListener('beforeprint', activerImpression)
    window.addEventListener('afterprint', desactiverImpression)
    return () => {
      window.removeEventListener('beforeprint', activerImpression)
      window.removeEventListener('afterprint', desactiverImpression)
    }
  }, [])

  const filtresResumeImpression = useMemo(() => {
    const segments = []
    if (recherche.trim()) segments.push(`« ${recherche.trim()} »`)
    if (filtreStatut === 'EN_COURS') segments.push(t('evenements.statuts.EN_COURS'))
    else if (filtreStatut === 'A_VENIR') segments.push(t('evenements.statuts.A_VENIR'))
    else if (filtreStatut === 'TERMINE') segments.push(t('evenements.termines'))
    if (peutGerer && filtreArchive === 'ARCHIVES') segments.push(t('evenements.kpiArchives'))
    else if (peutGerer && filtreArchive === 'TOUS') segments.push(t('evenements.tous'))
    return segments.join(' · ')
  }, [recherche, filtreStatut, filtreArchive, peutGerer, t])

  const imprimerEvenementsPdf = useCallback(() => {
    setDateImpression(new Date().toISOString())
    setModeImpression(true)
    window.setTimeout(() => window.print(), 50)
  }, [])

  const reinitialiserFiltres = useCallback(() => {
    setRecherche('')
    setFiltreStatut('TOUS')
    setFiltreArchive('ACTIFS')
    reinitialiserPage()
  }, [reinitialiserPage])

  const ouvrirCreation = useCallback(() => {
    setEvenementEnEdition(null)
    setFormulaireOuvert(true)
  }, [])

  // Callback stabilisé pour éviter de re-rendre chaque CarteEvenement mémoïsée.
  const ouvrirModification = useCallback((evenement) => {
    setEvenementEnEdition(evenement)
    setFormulaireOuvert(true)
  }, [])

  function fermerFormulaire() {
    if (enregistrementEnCours) return
    setFormulaireOuvert(false)
    setEvenementEnEdition(null)
    if (parametresUrl.get('creer')) {
      const copie = new URLSearchParams(parametresUrl)
      copie.delete('creer')
      setParametresUrl(copie, { replace: true })
    }
  }

  async function enregistrerEvenement(valeurs) {
    if (!peutGerer) return
    setEnregistrementEnCours(true)
    try {
      if (evenementEnEdition) {
        const modifie = await eventService.modifierEvenement(
          evenementEnEdition.id,
          valeurs,
          utilisateur,
        )
        setListeEvenements((actuels) =>
          actuels.map((item) => (item.id === modifie.id ? modifie : item)),
        )
        toast.succes(t('evenements.toastMisAJour', { titre: modifie.titre }))
      } else {
        const cree = await eventService.creerEvenement(valeurs, utilisateur)
        setListeEvenements((actuels) => [cree, ...actuels])
        reinitialiserPage()
        toast.succes(t('evenements.toastCree', { titre: cree.titre }))
      }
      fermerFormulaire()
    } catch (err) {
      toast.erreur(err.message || t('evenements.erreurEnregistrement'))
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  async function confirmerArchivage() {
    if (!peutGerer || !evenementAArchiver) return
    setArchivageEnCours(true)
    try {
      const archive = await eventService.archiverEvenement(evenementAArchiver.id, utilisateur)
      setListeEvenements((actuels) =>
        actuels.map((item) => (item.id === archive.id ? archive : item)),
      )
      toast.succes(t('evenements.toastArchive', { titre: archive.titre }))
      setEvenementAArchiver(null)
    } catch (err) {
      toast.erreur(err.message || t('evenements.erreurArchivage'))
    } finally {
      setArchivageEnCours(false)
    }
  }

  return (
    <div className="space-y-6">
      <EnTeteImpression
        titre={t('evenements.rapportTitre')}
        dateGeneration={dateImpression}
        resume={t('evenements.rapportResume', {
          total: evenementsFiltres.length,
          enCours: compteurs.enCours,
          aVenir: compteurs.aVenir,
          archives: compteurs.archives,
        })}
        filtres={filtresResumeImpression || t('commun.aucunFiltreActif')}
      />

      <div className="no-print">
        <EnTetePage
          titre={t('evenements.titre')}
          description={peutGerer ? t('evenements.descGestion') : t('evenements.descClient')}
        >
          {peutGerer && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={chargement || evenementsFiltres.length === 0}
                onClick={imprimerEvenementsPdf}
              >
                <Printer className="size-3.5" aria-hidden="true" />
                {t('evenements.imprimerPdf')}
              </Button>
              <Button type="button" onClick={ouvrirCreation}>
                <Plus className="size-4" aria-hidden="true" />
                {t('evenements.nouvelEvenement')}
              </Button>
            </>
          )}
        </EnTetePage>
      </div>

      {/* Indicateurs de synthèse */}
      <div className="no-print grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <CarteStatistique
          titre={t('evenements.kpiActifs')}
          valeur={compteurs.actifs}
          icone={CalendarDays}
          variante="primaire"
          delai="0ms"
        />
        <CarteStatistique
          titre={t('evenements.kpiEnCours')}
          valeur={compteurs.enCours}
          icone={Radio}
          variante="succes"
          delai="55ms"
        />
        <CarteStatistique
          titre={t('evenements.kpiAVenir')}
          valeur={compteurs.aVenir}
          icone={CalendarPlus}
          variante="info"
          delai="110ms"
        />
        <CarteStatistique
          titre={t('evenements.kpiArchives')}
          valeur={compteurs.archives}
          icone={Archive}
          variante="attention"
          delai="165ms"
        />
      </div>

      {/* Barre de recherche et filtres */}
      <BarreFiltresEvenements
        recherche={recherche}
        onChangerRecherche={(valeur) => {
          setRecherche(valeur)
          reinitialiserPage()
        }}
        filtreStatut={filtreStatut}
        onChangerStatut={(valeur) => {
          setFiltreStatut(valeur)
          reinitialiserPage()
        }}
        filtreArchive={filtreArchive}
        onChangerArchive={(valeur) => {
          setFiltreArchive(valeur)
          reinitialiserPage()
        }}
        tri={tri}
        onChangerTri={(valeur) => {
          setTri(valeur)
          reinitialiserPage()
        }}
        modeAffichage={modeAffichage}
        onChangerModeAffichage={setModeAffichage}
        peutVoirArchives={peutGerer}
        filtresActifs={filtresActifs}
        onReinitialiser={reinitialiserFiltres}
      />

      {erreur && (
        <Carte>
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {erreur}
            </span>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setCleActualisation((n) => n + 1)}
            >
              {t('commun.reessayer')}
            </Button>
          </div>
        </Carte>
      )}

      {/* Liste paginée (chargement / vide / cartes, tableau ou calendrier) */}
      <div ref={refListeEvenements} className="no-print scroll-mt-24">
        {chargement ? (
          <SqueletteListe
            variante={modeAffichage === 'tableau' ? 'tableau' : 'cartes'}
            nombre={Math.min(pagination.parPage, 6)}
          />
        ) : evenementsFiltres.length === 0 ? (
          <Carte>
            <EtatVide
              icone={CalendarX2}
              titre={t('evenements.videTitre')}
              message={
                filtresActifs ? t('evenements.videMsgFiltres') : t('evenements.videMsgInitial')
              }
              action={
                filtresActifs ? (
                  <Button type="button" variant="outline" onClick={reinitialiserFiltres}>
                    {t('commun.reinitialiserFiltres')}
                  </Button>
                ) : peutGerer ? (
                  <Button type="button" onClick={ouvrirCreation}>
                    {t('evenements.creerPremier')}
                  </Button>
                ) : null
              }
            />
          </Carte>
        ) : modeAffichage === 'calendrier' ? (
          <VueCalendrierEvenements evenements={evenementsFiltres} />
        ) : modeAffichage === 'cartes' ? (
          <div>
            <div
              key={`${pagination.pageValide}-${pagination.parPage}`}
              className={cn(
                'grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3',
                pagination.directionPage === 'precedent'
                  ? 'anim-page-precedente'
                  : 'anim-page-suivante',
              )}
            >
              {evenementsPage.map((evt, index) => (
                <CarteEvenement
                  key={evt.id}
                  evenement={evt}
                  peutGerer={peutGerer}
                  onModifier={ouvrirModification}
                  onArchiver={setEvenementAArchiver}
                  delai={`${index * 45}ms`}
                />
              ))}
            </div>

            <Pagination
              pageCourante={pagination.pageValide}
              nombreTotalPages={pagination.nombreTotalPages}
              totalElements={evenementsFiltres.length}
              parPage={pagination.parPage}
              taillesPage={pagination.taillesDisponibles}
              onChangerPage={pagination.changerPage}
              onChangerParPage={pagination.changerParPage}
            />
          </div>
        ) : (
          <Carte>
            <TableauAnime
              colonnes={colonnesTableau}
              lignes={evenementsPage}
              cleLigne={(evt) => evt.id}
              clePage={pagination.pageValide}
              direction={pagination.directionPage}
              rendreLigne={(evt) => (
                <>
                  <TableCell className="min-w-[200px]">
                    <Link
                      to={`/evenements/${evt.id}`}
                      className="font-semibold text-foreground no-underline hover:text-primary hover:underline"
                    >
                      {evt.titre}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      {evt.nombreTickets} ticket{evt.nombreTickets > 1 ? 's' : ''}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                    {formaterPlageDates(evt.dateDebut, evt.dateFin, langue)}
                  </TableCell>
                  <TableCell className="text-xs">{evt.lieu}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs">{evt.organisateurNom}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <BadgeStatutEvenement evenement={evt} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-end">
                    <div className="inline-flex items-center gap-1">
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/evenements/${evt.id}`} className="no-underline">
                          {t('commun.details')}
                        </Link>
                      </Button>
                      {peutGerer && !evt.archive && (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            title={t('commun.modifier')}
                            aria-label={`${t('commun.modifier')} ${evt.titre}`}
                            onClick={() => ouvrirModification(evt)}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            title={t('commun.archiver')}
                            aria-label={`${t('commun.archiver')} ${evt.titre}`}
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setEvenementAArchiver(evt)}
                          >
                            <Archive className="size-3.5" aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </>
              )}
            />

            <Pagination
              pageCourante={pagination.pageValide}
              nombreTotalPages={pagination.nombreTotalPages}
              totalElements={evenementsFiltres.length}
              parPage={pagination.parPage}
              taillesPage={pagination.taillesDisponibles}
              onChangerPage={pagination.changerPage}
              onChangerParPage={pagination.changerParPage}
            />
          </Carte>
        )}
      </div>

      {/* Tableau synthétique complet réservé exclusivement à l'impression / export PDF */}
      {modeImpression && !chargement && evenementsFiltres.length > 0 && (
        <table className="print-only w-full text-start text-xs">
          <thead>
            <tr>
              <th>{t('evenements.colEvenement')}</th>
              <th>{t('evenements.colDates')}</th>
              <th>{t('evenements.colLieu')}</th>
              <th>{t('evenements.colOrganisateur')}</th>
              <th>{t('evenements.colStatut')}</th>
              <th>{t('navigation.tickets')}</th>
            </tr>
          </thead>
          <tbody>
            {evenementsFiltres.map((evt) => {
              const statutCode = determinerStatutEvenement(evt)
              return (
                <tr key={evt.id}>
                  <td className="font-semibold">{evt.titre}</td>
                  <td className="whitespace-nowrap">
                    {formaterPlageDates(evt.dateDebut, evt.dateFin, langue)}
                  </td>
                  <td>{evt.lieu}</td>
                  <td className="whitespace-nowrap">{evt.organisateurNom}</td>
                  <td className="whitespace-nowrap">
                    {t(`evenements.statuts.${statutCode}`)}
                  </td>
                  <td className="whitespace-nowrap">{evt.nombreTickets}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {/* Modale de création / modification */}
      {formulaireOuvert && (
        <FormulaireEvenement
          key={evenementEnEdition?.id ?? 'nouveau'}
          ouverte={formulaireOuvert}
          evenementInitial={evenementEnEdition}
          enCours={enregistrementEnCours}
          onFermer={fermerFormulaire}
          onValider={enregistrerEvenement}
        />
      )}

      {/* Confirmation d'archivage (règle métier : jamais de suppression définitive) */}
      <ModaleConfirmation
        ouverte={Boolean(evenementAArchiver)}
        titre={t('evenements.confirmArchiverTitre')}
        message={
          evenementAArchiver
            ? t('evenements.confirmArchiverMsg', { titre: evenementAArchiver.titre })
            : ''
        }
        libelleConfirmer={t('commun.archiver')}
        variante="danger"
        chargement={archivageEnCours}
        onConfirmer={confirmerArchivage}
        onAnnuler={() => {
          if (!archivageEnCours) setEvenementAArchiver(null)
        }}
      />
    </div>
  )
}

export default PageEvenements
