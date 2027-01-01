import { useEffect, useState } from 'react'
import {
  Archive,
  ArrowLeft,
  CalendarDays,
  History,
  Lock,
  MessageSquare,
  Pencil,
  Ticket,
  UserPlus,
} from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import ModaleConfirmation from '@/components/common/ModaleConfirmation'
import Squelette from '@/components/common/Squelette'
import TimelineWorkflow from '@/components/dashboard/TimelineWorkflow'
import ActionsWorkflow from '@/components/tickets/ActionsWorkflow'
import BadgePriorite from '@/components/tickets/BadgePriorite'
import BadgeStatutTicket from '@/components/tickets/BadgeStatutTicket'
import FormulaireTicket from '@/components/tickets/FormulaireTicket'
import HistoriqueTicket from '@/components/tickets/HistoriqueTicket'
import IndicateurSla from '@/components/tickets/IndicateurSla'
import ModaleAffectation from '@/components/tickets/ModaleAffectation'
import SectionCommentaires from '@/components/tickets/SectionCommentaires'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import eventService from '@/services/eventService'
import ticketService from '@/services/ticketService'
import { STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { calculerInitiales } from '@/utils/formatTexte'
import {
  peutAffecterTicket,
  peutConsulterEvenements,
  peutConsulterTicket,
  peutModifierTicket,
} from '@/utils/permissions'

/**
 * Page de détail d'un ticket (/tickets/:id) — layout SaaS en 2 colonnes net :
 *  - Colonne gauche (8/12) : en-tête, description complète et onglets Commentaires / Historique
 *    (notes internes strictement masquées au Client) ;
 *  - Colonne droite sticky (4/12) : Workflow + transitions autorisées, suivi SLA,
 *    assignation technicien et métadonnées complètes.
 */
function PageDetailTicket() {
  const { id } = useParams()
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()

  const peutAffecter = peutAffecterTicket(utilisateur)
  const peutOuvrirLienEvenement = peutConsulterEvenements(utilisateur)

  const [ticket, setTicket] = useState(null)
  const [commentaires, setCommentaires] = useState([])
  const [historique, setHistorique] = useState([])
  const [evenementsActifs, setEvenementsActifs] = useState([])
  const [techniciens, setTechniciens] = useState([])

  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [accesRefuse, setAccesRefuse] = useState(false)

  const [transitionEnCours, setTransitionEnCours] = useState(false)
  const [envoiCommentaire, setEnvoiCommentaire] = useState(false)
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)
  const [modaleAffectationOuverte, setModaleAffectationOuverte] = useState(false)
  const [affectationEnCours, setAffectationEnCours] = useState(false)
  const [confirmationArchivage, setConfirmationArchivage] = useState(false)
  const [archivageEnCours, setArchivageEnCours] = useState(false)

  useEffect(() => {
    let composantActif = true

    async function chargerTicketComplet() {
      setChargement(true)
      setErreur('')
      setAccesRefuse(false)
      try {
        // 1. Vérifie d'abord l'accès strict au ticket demandé (/tickets/:id) avant tout autre appel.
        const detail = await ticketService.recupererTicketParId(id, utilisateur)
        if (!peutConsulterTicket(utilisateur, detail)) {
          if (composantActif) setAccesRefuse(true)
          return
        }

        // 2. Un Technicien n'a pas accès à /evenements côté API : on résout [] pour éviter un 403 bloquant.
        const peutLireEvenements = peutConsulterEvenements(utilisateur)
        const [listeCommentaires, journalHistorique, evenements, listeTechs] = await Promise.all([
          ticketService.recupererCommentaires(id, utilisateur),
          ticketService.recupererHistorique(id, utilisateur),
          peutLireEvenements ? eventService.recupererEvenements(utilisateur) : Promise.resolve([]),
          peutAffecter ? ticketService.recupererTechniciens(utilisateur) : Promise.resolve([]),
        ])
        if (composantActif) {
          const evenementAssocie = evenements.find(
            (evt) => Number(evt.id) === Number(detail.evenementId),
          )
          const techAssocie = listeTechs.find(
            (tech) => Number(tech.id) === Number(detail.technicienId),
          )
          const detailEnrichi = {
            ...detail,
            evenementTitre: evenementAssocie?.titre ?? detail.evenementTitre,
            technicienNom: techAssocie?.nom ?? detail.technicienNom,
          }
          setTicket(detailEnrichi)
          setCommentaires(listeCommentaires)
          setHistorique(journalHistorique)
          setEvenementsActifs(evenements.filter((evt) => !evt.archive))
          setTechniciens(listeTechs)
        }
      } catch (err) {
        if (composantActif) {
          if (err?.accesRefuse || err?.status === 403) {
            setAccesRefuse(true)
          } else {
            setErreur(err.message || t('tickets.erreurChargementDetail'))
          }
        }
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerTicketComplet()
    return () => {
      composantActif = false
    }
  }, [id, utilisateur, peutAffecter, t])

  async function rafraichirHistorique() {
    try {
      const journal = await ticketService.recupererHistorique(id, utilisateur)
      setHistorique(journal)
    } catch {
      // L'historique sera rechargé à l'affichage suivant.
    }
  }

  async function gererChangementStatut(nouveauStatut, motif) {
    setTransitionEnCours(true)
    try {
      const misAJour = await ticketService.changerStatutTicket(
        ticket.id,
        nouveauStatut,
        utilisateur,
        motif,
        ticket.statut,
      )
      setTicket(misAJour)
      await rafraichirHistorique()
      toast.succes(
        t('tickets.toastStatutChange', {
          statut: obtenirLibelleStatut(misAJour.statut, langue),
        }),
      )
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurTransition'))
    } finally {
      setTransitionEnCours(false)
    }
  }

  async function gererAjoutCommentaire(contenu, estInterne) {
    setEnvoiCommentaire(true)
    try {
      const cree = await ticketService.ajouterCommentaire(
        ticket.id,
        contenu,
        estInterne,
        utilisateur,
      )
      setCommentaires((actuels) => [...actuels, cree])
      await rafraichirHistorique()
      toast.succes(
        estInterne ? t('tickets.toastNoteEnregistree') : t('tickets.toastCommentairePublie'),
      )
      return true
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurCommentaire'))
      return false
    } finally {
      setEnvoiCommentaire(false)
    }
  }

  async function enregistrerModification(valeurs) {
    setEnregistrementEnCours(true)
    try {
      const modifie = await ticketService.modifierTicket(ticket.id, valeurs, utilisateur)
      setTicket(modifie)
      await rafraichirHistorique()
      setFormulaireOuvert(false)
      toast.succes(t('tickets.toastMisAJour', { reference: modifie.reference }))
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurModification'))
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  async function confirmerAffectation(technicienId) {
    setAffectationEnCours(true)
    try {
      const misAJour = await ticketService.affecterTicket(ticket.id, technicienId, utilisateur)
      setTicket(misAJour)
      await rafraichirHistorique()
      setModaleAffectationOuverte(false)
      toast.succes(t('tickets.toastAffecteDetail', { nom: misAJour.technicienNom }))
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurAffectation'))
    } finally {
      setAffectationEnCours(false)
    }
  }

  async function confirmerArchivage() {
    setArchivageEnCours(true)
    try {
      const archive = await ticketService.archiverTicket(ticket.id, utilisateur)
      setTicket(archive)
      await rafraichirHistorique()
      setConfirmationArchivage(false)
      toast.succes(t('tickets.toastArchive', { reference: archive.reference }))
    } catch (err) {
      toast.erreur(err.message || t('tickets.erreurArchivage'))
    } finally {
      setArchivageEnCours(false)
    }
  }

  if (accesRefuse || (ticket && !peutConsulterTicket(utilisateur, ticket))) {
    return <Navigate to="/acces-refuse" replace state={{ cheminRefuse: `/tickets/${id}` }} />
  }

  if (chargement) {
    return (
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Carte>
            <Squelette largeur="30%" hauteur="1.2rem" className="mb-3" />
            <Squelette largeur="65%" hauteur="1.75rem" className="mb-5" />
            <Squelette hauteur="180px" />
          </Carte>
        </div>
        <div className="lg:col-span-4">
          <Carte>
            <Squelette largeur="50%" hauteur="1.2rem" className="mb-3" />
            <Squelette hauteur="260px" />
          </Carte>
        </div>
      </div>
    )
  }

  if (erreur || !ticket) {
    return (
      <Carte>
        <EtatVide
          icone={Ticket}
          titre={t('tickets.introuvableTitre')}
          message={erreur || t('tickets.introuvableMsg')}
          action={
            <Button asChild>
              <Link to="/tickets" className="no-underline">
                {t('tickets.retourTickets')}
              </Link>
            </Button>
          }
        />
      </Carte>
    )
  }

  const estCloture = ticket.statut === STATUTS_TICKET.CLOTURE
  const peutModifier = peutModifierTicket(utilisateur, ticket)

  return (
    <div className="space-y-6">
      {/* Barre supérieure retour + actions d'édition */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
          <Link to="/tickets" className="no-underline">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t('tickets.retourTickets')}
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {peutModifier && (
            <Button type="button" variant="outline" size="sm" onClick={() => setFormulaireOuvert(true)}>
              <Pencil className="size-3.5" aria-hidden="true" />
              {t('commun.modifier')}
            </Button>
          )}

          {peutAffecter && !ticket.archive && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-destructive/35 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmationArchivage(true)}
            >
              <Archive className="size-3.5" aria-hidden="true" />
              {t('commun.archiver')}
            </Button>
          )}
        </div>
      </div>

      {/* Layout 2 colonnes net : gauche (Description + Commentaires/Historique) / droite sticky (Workflow, SLA, Assignation, Métadonnées) */}
      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Colonne principale (gauche) */}
        <div className="space-y-6 lg:col-span-8">
          {/* En-tête de ticket + description */}
          <Carte>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary dark:bg-indigo-500/18 dark:text-indigo-300 tabular-nums">
                  {ticket.reference}
                </span>
                <BadgePriorite priorite={ticket.priorite} />
                <BadgeStatutTicket statut={ticket.statut} />
              </div>

              <div>
                <h1 className="m-0 text-xl font-bold tracking-tight text-foreground sm:text-2xl leading-snug">
                  {ticket.titre}
                </h1>
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5 text-primary/80" aria-hidden="true" />
                  {peutOuvrirLienEvenement ? (
                    <Link
                      to={`/evenements/${ticket.evenementId}`}
                      className="font-medium text-muted-foreground no-underline hover:text-primary hover:underline"
                    >
                      {ticket.evenementTitre}
                    </Link>
                  ) : (
                    <span>{ticket.evenementTitre}</span>
                  )}
                </div>
              </div>

              {estCloture && (
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-xl bg-muted/50 px-4 py-3 text-xs text-muted-foreground ring-1 ring-inset ring-border"
                >
                  <Lock className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
                  <span>
                    {t('tickets.bandeauClotureDebut')}{' '}
                    <strong className="text-foreground">{t('tickets.bandeauClotureGras')}</strong>.{' '}
                    {t('tickets.bandeauClotureFin')}
                  </span>
                </div>
              )}

              {ticket.archive && (
                <div
                  role="note"
                  className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 px-4 py-3 text-xs text-amber-800 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300"
                >
                  <Archive className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{t('tickets.bandeauArchive')}</span>
                </div>
              )}

              <Separator />

              <div>
                <h2 className="m-0 mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {t('tickets.descriptionIncident')}
                </h2>
                <p className="m-0 whitespace-pre-line text-sm text-foreground/90 leading-relaxed">
                  {ticket.description}
                </p>
              </div>
            </div>
          </Carte>

          {/* Fil de commentaires & historique */}
          <Carte delai="80ms">
            <Tabs defaultValue="commentaires" className="w-full">
              <TabsList className="mb-5 grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
                <TabsTrigger value="commentaires" className="gap-1.5">
                  <MessageSquare className="size-3.5" aria-hidden="true" />
                  {t('tickets.ongletCommentaires')}
                  <Badge variant="secondary" className="ms-1 h-4 px-1.5 text-[10px] tabular-nums">
                    {commentaires.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="historique" className="gap-1.5">
                  <History className="size-3.5" aria-hidden="true" />
                  {t('tickets.ongletHistorique')}
                  <Badge variant="secondary" className="ms-1 h-4 px-1.5 text-[10px] tabular-nums">
                    {historique.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="commentaires">
                <SectionCommentaires
                  ticket={ticket}
                  utilisateur={utilisateur}
                  commentaires={commentaires}
                  envoiEnCours={envoiCommentaire}
                  onAjouterCommentaire={gererAjoutCommentaire}
                />
              </TabsContent>

              <TabsContent value="historique">
                <HistoriqueTicket historique={historique} utilisateur={utilisateur} />
              </TabsContent>
            </Tabs>
          </Carte>
        </div>

        {/* Panneau latéral sticky (droite) : Workflow, SLA, Assignation & Métadonnées */}
        <aside
          aria-label={t('tickets.panneauMetaAria')}
          className="space-y-5 lg:sticky lg:top-[7.25rem] lg:col-span-4 lg:self-start"
        >
          {/* 1. Workflow & transitions autorisées */}
          <Carte
            titre={t('tickets.carteWorkflow')}
            actions={<BadgeStatutTicket statut={ticket.statut} />}
            delai="40ms"
          >
            <div className="space-y-4">
              <TimelineWorkflow statutActuel={ticket.statut} compact />
              <Separator />
              <ActionsWorkflow
                ticket={ticket}
                utilisateur={utilisateur}
                enCours={transitionEnCours}
                compact
                onChangerStatut={gererChangementStatut}
              />
            </div>
          </Carte>

          {/* 2. Suivi SLA */}
          <Carte titre={t('tickets.carteSla')} delai="80ms">
            <IndicateurSla ticket={ticket} compact={false} />
          </Carte>

          {/* 3. Assignation & métadonnées */}
          <Carte titre={t('tickets.carteAssignation')} delai="120ms">
            <div className="space-y-4">
              {/* Bloc assignation technicien */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 p-3 ring-1 ring-inset ring-border/70">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar className="size-8 shrink-0">
                    <AvatarFallback className="text-xs font-semibold">
                      {ticket.technicienNom ? calculerInitiales(ticket.technicienNom) : '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      {t('tickets.technicienAffecte')}
                    </div>
                    <div className="truncate text-xs font-semibold text-foreground">
                      {ticket.technicienNom || (
                        <span className="italic font-normal text-muted-foreground">
                          {t('commun.nonAffecte')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {peutAffecter && !estCloture && !ticket.archive && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setModaleAffectationOuverte(true)}
                  >
                    <UserPlus className="size-3.5" aria-hidden="true" />
                    {ticket.technicienNom ? t('tickets.changer') : t('tickets.affecter')}
                  </Button>
                )}
              </div>

              {/* Métadonnées tabulaires */}
              <dl className="m-0 divide-y divide-border/70 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">{t('tickets.colReference')}</dt>
                  <dd className="m-0 font-mono font-semibold text-foreground">{ticket.reference}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">{t('tickets.evenement')}</dt>
                  <dd className="m-0 text-end font-medium">
                    {peutOuvrirLienEvenement ? (
                      <Link
                        to={`/evenements/${ticket.evenementId}`}
                        className="text-primary no-underline hover:underline"
                      >
                        {ticket.evenementTitre}
                      </Link>
                    ) : (
                      ticket.evenementTitre
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">{t('tickets.demandeur')}</dt>
                  <dd className="m-0 text-end font-medium text-foreground">
                    {ticket.demandeurNom}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">{t('tickets.creeLeLabel')}</dt>
                  <dd className="m-0 text-end text-foreground">
                    {formaterDateHeure(ticket.dateCreation, langue)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                  <dt className="text-muted-foreground">{t('tickets.echeanceSla')}</dt>
                  <dd className="m-0 text-end font-medium text-foreground">
                    {formaterDateHeure(ticket.echeance, langue)}
                  </dd>
                </div>
              </dl>
            </div>
          </Carte>
        </aside>
      </div>

      {formulaireOuvert && (
        <FormulaireTicket
          key={ticket.id}
          ouverte={formulaireOuvert}
          ticketInitial={ticket}
          evenementsActifs={evenementsActifs}
          enCours={enregistrementEnCours}
          onFermer={() => {
            if (!enregistrementEnCours) setFormulaireOuvert(false)
          }}
          onValider={enregistrerModification}
        />
      )}

      {modaleAffectationOuverte && (
        <ModaleAffectation
          key={ticket.id}
          ouverte={modaleAffectationOuverte}
          ticket={ticket}
          techniciens={techniciens}
          enCours={affectationEnCours}
          onFermer={() => {
            if (!affectationEnCours) setModaleAffectationOuverte(false)
          }}
          onConfirmer={confirmerAffectation}
        />
      )}

      <ModaleConfirmation
        ouverte={confirmationArchivage}
        titre={t('tickets.confirmArchiverTitre')}
        message={t('tickets.confirmArchiverDetailMsg', { reference: ticket.reference })}
        libelleConfirmer={t('commun.archiver')}
        variante="danger"
        chargement={archivageEnCours}
        onConfirmer={confirmerArchivage}
        onAnnuler={() => {
          if (!archivageEnCours) setConfirmationArchivage(false)
        }}
      />
    </div>
  )
}

export default PageDetailTicket
