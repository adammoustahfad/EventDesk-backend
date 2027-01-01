import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Cog,
  Download,
  Inbox,
  Plus,
  Printer,
  Ticket,
} from 'lucide-react'
import Carte from '@/components/common/Carte'
import EnTetePage from '@/components/common/EnTetePage'
import EtatVide from '@/components/common/EtatVide'
import ModaleConfirmation from '@/components/common/ModaleConfirmation'
import Pagination from '@/components/common/Pagination'
import SqueletteListe from '@/components/common/SqueletteListe'
import CarteStatistique from '@/components/dashboard/CarteStatistique'
import BarreActionsGroupees from '@/components/tickets/BarreActionsGroupees'
import BarreFiltresTickets from '@/components/tickets/BarreFiltresTickets'
import FormulaireTicket from '@/components/tickets/FormulaireTicket'
import ModaleAffectation from '@/components/tickets/ModaleAffectation'
import RapportImpressionTickets from '@/components/tickets/RapportImpressionTickets'
import TableauTickets from '@/components/tickets/TableauTickets'
import TicketCard from '@/components/tickets/TicketCard'
import TiroirApercuTicket from '@/components/tickets/TiroirApercuTicket'
import VueKanbanTickets from '@/components/tickets/VueKanbanTickets'
import { Button } from '@/components/ui/button'
import { useActionsGroupeesTickets } from '@/hooks/useActionsGroupeesTickets'
import { useAuth } from '@/hooks/useAuth'
import { useFiltresTickets } from '@/hooks/useFiltresTickets'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'
import eventService from '@/services/eventService'
import ticketService from '@/services/ticketService'
import {
  ROLES,
  obtenirLibellePriorite,
  obtenirLibelleStatut,
} from '@/utils/constantes'
import { telechargerCsvTickets } from '@/utils/exportTickets'
import {
  peutAffecterTicket,
  peutConsulterEvenements,
  peutConsulterTicket,
  peutCreerTicket,
  peutModifierTicket,
} from '@/utils/permissions'

/**
 * Page principale de gestion des tickets (/tickets) :
 * orchestre le chargement, les vues (Tableau, Cartes, Kanban), l'aperçu rapide latéral,
 * les actions groupées et l'export CSV / impression PDF.
 */
function PageTickets() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()

  const peutAffecter = peutAffecterTicket(utilisateur)
  const peutCreer = peutCreerTicket(utilisateur)
  const peutSelectionnerMasse = utilisateur?.role !== ROLES.CLIENT

  const [listeTickets, setListeTickets] = useState([])
  const [evenements, setEvenements] = useState([])
  const [techniciens, setTechniciens] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [cleActualisation, setCleActualisation] = useState(0)
  const refListeTickets = useRef(null)

  const filtres = useFiltresTickets(listeTickets, utilisateur, refListeTickets)

  const appliquerMisesAJourLot = useCallback((misAJourParId) => {
    setListeTickets((actuels) => actuels.map((item) => misAJourParId.get(item.id) ?? item))
  }, [])

  const actionsGroupees = useActionsGroupeesTickets({
    ticketsFiltres: filtres.ticketsFiltres,
    ticketsPage: filtres.ticketsPage,
    techniciens,
    utilisateur,
    onTicketsMisAJour: appliquerMisesAJourLot,
    toast,
  })
  const { viderSelection } = actionsGroupees

  // Aperçu rapide, impression PDF et modales individuelles
  const [ticketApercu, setTicketApercu] = useState(null)
  const [modeImpression, setModeImpression] = useState(false)
  const [dateImpression, setDateImpression] = useState('')
  const [formulaireOuvert, setFormulaireOuvert] = useState(
    () => filtres.ouvrirCreationUrl && peutCreer,
  )
  const [dernierCreerUrl, setDernierCreerUrl] = useState(filtres.ouvrirCreationUrl)
  const [ticketEnEdition, setTicketEnEdition] = useState(null)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)
  const [ticketAAffecter, setTicketAAffecter] = useState(null)
  const [affectationEnCours, setAffectationEnCours] = useState(false)
  const [ticketAArchiver, setTicketAArchiver] = useState(null)
  const [archivageEnCours, setArchivageEnCours] = useState(false)

  if (filtres.ouvrirCreationUrl !== dernierCreerUrl) {
    setDernierCreerUrl(filtres.ouvrirCreationUrl)
    if (filtres.ouvrirCreationUrl && peutCreer) {
      setTicketEnEdition(null)
      setFormulaireOuvert(true)
    }
  }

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

  useEffect(() => {
    let composantActif = true

    async function chargerDonnees() {
      setChargement(true)
      setErreur('')
      try {
        // Un Technicien n'a pas accès à /evenements côté API : on évite un 403 bloquant dans Promise.all.
        const peutLireEvenements = peutConsulterEvenements(utilisateur)
        const [ticketsCharges, evenementsCharges, techniciensCharges] = await Promise.all([
          ticketService.recupererTickets(utilisateur),
          peutLireEvenements ? eventService.recupererEvenements(utilisateur) : Promise.resolve([]),
          peutAffecter ? ticketService.recupererTechniciens(utilisateur) : Promise.resolve([]),
        ])
        if (composantActif) {
          const titresEvenements = new Map(
            evenementsCharges.map((evt) => [Number(evt.id), evt.titre]),
          )
          const nomsTechniciens = new Map(
            techniciensCharges.map((tech) => [Number(tech.id), tech.nom]),
          )
          // Défense en profondeur : conserve uniquement les tickets autorisés pour le rôle courant
          // et enrichit les libellés lorsque API Platform renvoie des IRI simples (/api/events/{id}).
          setListeTickets(
            ticketsCharges
              .filter((item) => peutConsulterTicket(utilisateur, item))
              .map((item) => ({
                ...item,
                evenementTitre: titresEvenements.get(Number(item.evenementId)) ?? item.evenementTitre,
                technicienNom:
                  (item.technicienId ? nomsTechniciens.get(Number(item.technicienId)) : null) ??
                  item.technicienNom,
              })),
          )
          setEvenements(evenementsCharges)
          setTechniciens(techniciensCharges)
          setTicketApercu(null)
          viderSelection()
        }
      } catch (err) {
        if (composantActif) {
          setErreur(err.message || t('tickets.erreurChargement'))
        }
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerDonnees()
    return () => {
      composantActif = false
    }
  }, [utilisateur, peutAffecter, cleActualisation, viderSelection, t])

  const evenementsActifs = useMemo(
    () => evenements.filter((evt) => !evt.archive),
    [evenements],
  )

  const ouvrirCreation = useCallback(() => {
    setTicketEnEdition(null)
    setFormulaireOuvert(true)
  }, [])

  const ouvrirModification = useCallback((ticket) => {
    setTicketEnEdition(ticket)
    setFormulaireOuvert(true)
  }, [])

  const verifierModification = useCallback(
    (ticket) => peutModifierTicket(utilisateur, ticket),
    [utilisateur],
  )

  function fermerFormulaire() {
    if (enregistrementEnCours) return
    setFormulaireOuvert(false)
    setTicketEnEdition(null)
    if (filtres.parametresUrl.get('creer')) {
      filtres.mettreAJourParametreUrl('creer', '', '')
    }
  }

  async function enregistrerTicket(valeurs) {
    setEnregistrementEnCours(true)
    try {
      if (ticketEnEdition) {
        const modifie = await ticketService.modifierTicket(ticketEnEdition.id, valeurs, utilisateur)
        setListeTickets((actuels) =>
          actuels.map((item) => (item.id === modifie.id ? modifie : item)),
        )
        toast.succes(t('tickets.toastMisAJour', { reference: modifie.reference }))
      } else {
        const cree = await ticketService.creerTicket(valeurs, utilisateur)
        setListeTickets((actuels) => [cree, ...actuels])
        filtres.reinitialiserPage()
        toast.succes(t('tickets.toastCree', { reference: cree.reference }))
      }
      fermerFormulaire()
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurEnregistrement'))
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  async function confirmerAffectation(technicienId) {
    if (!ticketAAffecter) return
    setAffectationEnCours(true)
    try {
      const misAJour = await ticketService.affecterTicket(
        ticketAAffecter.id,
        technicienId,
        utilisateur,
      )
      setListeTickets((actuels) =>
        actuels.map((item) => (item.id === misAJour.id ? misAJour : item)),
      )
      toast.succes(
        t('tickets.toastAffecte', {
          reference: misAJour.reference,
          nom: misAJour.technicienNom,
        }),
      )
      setTicketAAffecter(null)
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurAffectation'))
    } finally {
      setAffectationEnCours(false)
    }
  }

  async function confirmerArchivage() {
    if (!ticketAArchiver) return
    setArchivageEnCours(true)
    try {
      const archive = await ticketService.archiverTicket(ticketAArchiver.id, utilisateur)
      setListeTickets((actuels) =>
        actuels.map((item) => (item.id === archive.id ? archive : item)),
      )
      actionsGroupees.retirerDeLaSelection(archive.id)
      toast.succes(t('tickets.toastArchive', { reference: archive.reference }))
      setTicketAArchiver(null)
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurArchivage'))
    } finally {
      setArchivageEnCours(false)
    }
  }

  function exporterTicketsCsv() {
    if (filtres.ticketsFiltres.length === 0) {
      toast.avertissement(t('tickets.toastCsvVide'))
      return
    }
    telechargerCsvTickets(filtres.ticketsFiltres, langue)
    toast.succes(t('tickets.toastCsvSucces', { count: filtres.ticketsFiltres.length }))
  }

  function imprimerRapportPdf() {
    setDateImpression(new Date().toISOString())
    setModeImpression(true)
    window.setTimeout(() => window.print(), 50)
  }

  const filtresResumeImpression = useMemo(() => {
    const segments = []
    if (filtres.recherche.trim()) {
      segments.push(`« ${filtres.recherche.trim()} »`)
    }
    if (filtres.filtreStatut !== 'TOUS') {
      segments.push(obtenirLibelleStatut(filtres.filtreStatut, langue))
    }
    if (filtres.filtrePriorite !== 'TOUTES') {
      segments.push(obtenirLibellePriorite(filtres.filtrePriorite, langue))
    }
    if (filtres.filtreEvenement !== 'TOUS') {
      const evt = evenements.find((item) => String(item.id) === String(filtres.filtreEvenement))
      if (evt?.titre) segments.push(evt.titre)
    }
    if (filtres.uniquementEnRetard) {
      segments.push(t('tickets.kpiEnRetard'))
    }
    if (filtres.filtreRapide === 'mes') {
      segments.push(t('tickets.rapideMesTickets'))
    } else if (filtres.filtreRapide === 'sla') {
      segments.push(t('tickets.rapideSlaRisque'))
    } else if (filtres.filtreRapide === 'non_affectes') {
      segments.push(t('tickets.rapideNonAffectes'))
    }
    return segments.join(' · ')
  }, [
    filtres.recherche,
    filtres.filtreStatut,
    filtres.filtrePriorite,
    filtres.filtreEvenement,
    filtres.uniquementEnRetard,
    filtres.filtreRapide,
    evenements,
    langue,
    t,
  ])

  const titrePage =
    utilisateur?.role === ROLES.CLIENT
      ? t('tickets.titreMesTickets')
      : utilisateur?.role === ROLES.TECHNICIEN
        ? t('tickets.titreAffectes')
        : t('tickets.titreGestion')

  return (
    <div className="space-y-6">
      <div className="no-print">
        <EnTetePage titre={titrePage} description={t('tickets.description')}>
          {peutAffecter && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={exporterTicketsCsv}
                disabled={chargement || filtres.ticketsFiltres.length === 0}
              >
                <Download className="size-3.5" aria-hidden="true" />
                {t('tickets.exporterCsv')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={imprimerRapportPdf}
                disabled={chargement || filtres.ticketsFiltres.length === 0}
              >
                <Printer className="size-3.5" aria-hidden="true" />
                {t('tickets.imprimerPdf')}
              </Button>
            </>
          )}
          {peutCreer && (
            <Button type="button" onClick={ouvrirCreation}>
              <Plus className="size-4" aria-hidden="true" />
              {t('tickets.nouveauTicket')}
            </Button>
          )}
        </EnTetePage>
      </div>

      {/* Indicateurs de synthèse */}
      <div className="no-print grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <CarteStatistique
          titre={t('tickets.kpiActifs')}
          valeur={filtres.compteurs.total}
          icone={Ticket}
          variante="primaire"
          delai="0ms"
        />
        <CarteStatistique
          titre={t('tickets.kpiEnAttente')}
          valeur={filtres.compteurs.ouverts}
          icone={Inbox}
          variante="info"
          delai="55ms"
        />
        <CarteStatistique
          titre={t('tickets.kpiEnCours')}
          valeur={filtres.compteurs.enCours}
          icone={Cog}
          variante="attention"
          delai="110ms"
        />
        <CarteStatistique
          titre={t('tickets.kpiEnRetard')}
          valeur={filtres.compteurs.enRetard}
          icone={AlertTriangle}
          variante={filtres.compteurs.enRetard > 0 ? 'danger' : 'succes'}
          delai="165ms"
        />
      </div>

      {/* Recherche intelligente, filtres rapides et persistance URL */}
      <BarreFiltresTickets
        roleUtilisateur={utilisateur?.role}
        recherche={filtres.recherche}
        onChangerRecherche={filtres.changerRecherche}
        filtreStatut={filtres.filtreStatut}
        onChangerStatut={(valeur) => {
          filtres.mettreAJourParametreUrl('statut', valeur, 'TOUS', { reinitialiserPage: true })
        }}
        filtrePriorite={filtres.filtrePriorite}
        onChangerPriorite={(valeur) => {
          filtres.mettreAJourParametreUrl('priorite', valeur, 'TOUTES', { reinitialiserPage: true })
        }}
        filtreEvenement={filtres.filtreEvenement}
        onChangerEvenement={(valeur) => {
          filtres.mettreAJourParametreUrl('evenement', valeur, 'TOUS', { reinitialiserPage: true })
        }}
        evenements={evenements}
        uniquementEnRetard={filtres.uniquementEnRetard}
        onChangerUniquementEnRetard={(valeur) => {
          filtres.mettreAJourParametreUrl('retard', valeur ? '1' : '', '', {
            reinitialiserPage: true,
          })
        }}
        filtreRapide={filtres.filtreRapide}
        onChangerFiltreRapide={(valeur) => {
          filtres.mettreAJourParametreUrl('rapide', valeur, '', { reinitialiserPage: true })
        }}
        tri={filtres.tri}
        onChangerTri={(valeur) =>
          filtres.mettreAJourParametreUrl('tri', valeur, 'ECHEANCE_ASC', {
            reinitialiserPage: true,
          })
        }
        modeAffichage={filtres.modeAffichage}
        onChangerModeAffichage={(valeur) => {
          viderSelection()
          filtres.mettreAJourParametreUrl('vue', valeur, 'tableau')
        }}
        filtresActifs={filtres.filtresActifs}
        onReinitialiser={() => {
          viderSelection()
          filtres.reinitialiserFiltres()
        }}
      />

      {filtres.modeAffichage === 'tableau' && peutSelectionnerMasse && (
        <BarreActionsGroupees
          ticketsSelectionnes={actionsGroupees.ticketsSelectionnes}
          utilisateur={utilisateur}
          peutAffecter={peutAffecter}
          techniciens={techniciens}
          actionEnCours={actionsGroupees.actionEnCours}
          onDemanderChangementStatut={(statut) =>
            actionsGroupees.setActionEnAttente({ type: 'STATUT', valeur: statut })
          }
          onDemanderAffectation={(technicienId) =>
            actionsGroupees.setActionEnAttente({ type: 'AFFECTATION', valeur: technicienId })
          }
          onDeselectionnerTout={viderSelection}
        />
      )}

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

      {/* Liste des tickets (chargement / vide / Tableau / Cartes / Kanban) */}
      <div ref={refListeTickets} className="scroll-mt-24">
        {chargement ? (
          <SqueletteListe
            variante={
              filtres.modeAffichage === 'kanban'
                ? 'kanban'
                : filtres.modeAffichage === 'cartes'
                  ? 'cartes'
                  : 'tableau'
            }
            nombre={Math.min(filtres.parPage, 6)}
          />
        ) : filtres.ticketsFiltres.length === 0 ? (
          <Carte>
            <EtatVide
              icone={Ticket}
              titre={t('tickets.videTitre')}
              message={
                filtres.filtresActifs ? t('tickets.videMsgFiltres') : t('tickets.videMsgInitial')
              }
              action={
                filtres.filtresActifs ? (
                  <Button type="button" variant="outline" onClick={filtres.reinitialiserFiltres}>
                    {t('commun.reinitialiserFiltres')}
                  </Button>
                ) : peutCreer ? (
                  <Button type="button" onClick={ouvrirCreation}>
                    {t('tickets.signalerTicket')}
                  </Button>
                ) : null
              }
            />
          </Carte>
        ) : filtres.modeAffichage === 'kanban' ? (
          <div className="no-print">
            <VueKanbanTickets tickets={filtres.ticketsFiltres} onApercu={setTicketApercu} />
          </div>
        ) : filtres.modeAffichage === 'tableau' ? (
          <Carte className="no-print">
            <TableauTickets
              tickets={filtres.ticketsPage}
              pageValide={filtres.pageValide}
              directionPage={filtres.directionPage}
              peutSelectionner={peutSelectionnerMasse}
              idsSelectionnes={actionsGroupees.idsSelectionnes}
              onBasculerSelection={actionsGroupees.basculerSelectionTicket}
              onBasculerToutPage={actionsGroupees.basculerSelectionPage}
              peutModifierTicket={verifierModification}
              peutAffecter={peutAffecter}
              onApercu={setTicketApercu}
              onModifier={ouvrirModification}
              onAffecter={setTicketAAffecter}
              onArchiver={setTicketAArchiver}
            />

            <Pagination
              pageCourante={filtres.pageValide}
              nombreTotalPages={filtres.nombreTotalPages}
              totalElements={filtres.ticketsFiltres.length}
              parPage={filtres.parPage}
              taillesPage={filtres.taillesDisponibles}
              onChangerPage={filtres.changerPage}
              onChangerParPage={filtres.changerParPage}
            />
          </Carte>
        ) : (
          <div className="no-print">
            <div
              key={`${filtres.pageValide}-${filtres.parPage}`}
              className={cn(
                'grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3',
                filtres.directionPage === 'precedent'
                  ? 'anim-page-precedente'
                  : 'anim-page-suivante',
              )}
            >
              {filtres.ticketsPage.map((ticket, index) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  peutModifier={verifierModification(ticket)}
                  peutAffecter={peutAffecter}
                  onApercu={setTicketApercu}
                  onModifier={ouvrirModification}
                  onAffecter={setTicketAAffecter}
                  delai={`${index * 45}ms`}
                />
              ))}
            </div>

            <Pagination
              pageCourante={filtres.pageValide}
              nombreTotalPages={filtres.nombreTotalPages}
              totalElements={filtres.ticketsFiltres.length}
              parPage={filtres.parPage}
              taillesPage={filtres.taillesDisponibles}
              onChangerPage={filtres.changerPage}
              onChangerParPage={filtres.changerParPage}
            />
          </div>
        )}
      </div>

      <RapportImpressionTickets
        tickets={filtres.ticketsFiltres}
        compteurs={filtres.compteurs}
        dateImpression={dateImpression}
        filtresResume={filtresResumeImpression}
        modeImpression={modeImpression}
        chargement={chargement}
      />

      <TiroirApercuTicket
        ticket={ticketApercu}
        utilisateur={utilisateur}
        peutModifier={ticketApercu ? verifierModification(ticketApercu) : false}
        peutAffecter={peutAffecter}
        onFermer={() => setTicketApercu(null)}
        onModifier={ouvrirModification}
        onAffecter={setTicketAAffecter}
        onArchiver={setTicketAArchiver}
      />

      {formulaireOuvert && (
        <FormulaireTicket
          key={ticketEnEdition?.id ?? `nouveau-${filtres.filtreEvenement}`}
          ouverte={formulaireOuvert}
          ticketInitial={ticketEnEdition}
          evenementsActifs={evenementsActifs}
          evenementPreselectionne={filtres.filtreEvenement !== 'TOUS' ? filtres.filtreEvenement : ''}
          enCours={enregistrementEnCours}
          onFermer={fermerFormulaire}
          onValider={enregistrerTicket}
        />
      )}

      {ticketAAffecter && (
        <ModaleAffectation
          key={ticketAAffecter.id}
          ouverte={Boolean(ticketAAffecter)}
          ticket={ticketAAffecter}
          techniciens={techniciens}
          enCours={affectationEnCours}
          onFermer={() => {
            if (!affectationEnCours) setTicketAAffecter(null)
          }}
          onConfirmer={confirmerAffectation}
        />
      )}

      <ModaleConfirmation
        ouverte={Boolean(actionsGroupees.actionEnAttente)}
        titre={t('tickets.confirmGroupeeTitre')}
        message={actionsGroupees.libelleConfirmation}
        libelleConfirmer={t('commun.confirmer')}
        chargement={actionsGroupees.actionEnCours}
        onConfirmer={actionsGroupees.executerActionGroupee}
        onAnnuler={() => {
          if (!actionsGroupees.actionEnCours) actionsGroupees.setActionEnAttente(null)
        }}
      />

      <ModaleConfirmation
        ouverte={Boolean(ticketAArchiver)}
        titre={t('tickets.confirmArchiverTitre')}
        message={
          ticketAArchiver
            ? t('tickets.confirmArchiverMsg', {
                reference: ticketAArchiver.reference,
                titre: ticketAArchiver.titre,
              })
            : ''
        }
        libelleConfirmer={t('commun.archiver')}
        variante="danger"
        chargement={archivageEnCours}
        onConfirmer={confirmerArchivage}
        onAnnuler={() => {
          if (!archivageEnCours) setTicketAArchiver(null)
        }}
      />
    </div>
  )
}

export default PageTickets
