import { useEffect, useState } from 'react'
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  MapPin,
  Pencil,
  PlusCircle,
  Ticket,
  UserCheck,
} from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EnTetePage from '@/components/common/EnTetePage'
import EtatVide from '@/components/common/EtatVide'
import ModaleConfirmation from '@/components/common/ModaleConfirmation'
import Squelette from '@/components/common/Squelette'
import TableauAnime from '@/components/common/TableauAnime'
import BadgeStatutEvenement from '@/components/events/BadgeStatutEvenement'
import FormulaireEvenement from '@/components/events/FormulaireEvenement'
import BadgePriorite from '@/components/tickets/BadgePriorite'
import BadgeStatutTicket from '@/components/tickets/BadgeStatutTicket'
import { Button } from '@/components/ui/button'
import { TableCell } from '@/components/ui/table'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useToast } from '@/hooks/useToast'
import eventService from '@/services/eventService'
import ticketService from '@/services/ticketService'
import { formaterDateHeure } from '@/utils/formatDate'
import {
  peutConsulterEvenement,
  peutConsulterTicket,
  peutGererEvenements,
} from '@/utils/permissions'

/**
 * Page de détail d'un événement (/evenements/:id).
 * Affiche toutes les métadonnées, les tickets liés, et les actions autorisées
 * selon le rôle (signaler un incident, modifier ou archiver).
 */
function PageDetailEvenement() {
  const { id } = useParams()
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const toast = useToast()
  const peutGerer = peutGererEvenements(utilisateur)

  const colonnesTickets = [
    { cle: 'reference', libelle: t('dashboard.colReference') },
    { cle: 'titre', libelle: t('evenements.colIncident') },
    { cle: 'priorite', libelle: t('dashboard.colPriorite') },
    { cle: 'statut', libelle: t('dashboard.colStatut') },
    { cle: 'technicien', libelle: t('dashboard.colTechnicien') },
  ]

  const [evenement, setEvenement] = useState(null)
  const [ticketsAssocies, setTicketsAssocies] = useState([])
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')
  const [accesRefuse, setAccesRefuse] = useState(false)

  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)
  const [confirmationArchivage, setConfirmationArchivage] = useState(false)
  const [archivageEnCours, setArchivageEnCours] = useState(false)

  useEffect(() => {
    let composantActif = true

    async function chargerDetail() {
      setChargement(true)
      setErreur('')
      setAccesRefuse(false)
      try {
        const donnees = await eventService.recupererEvenementParId(id, utilisateur)
        if (!peutConsulterEvenement(utilisateur, donnees)) {
          if (composantActif) setAccesRefuse(true)
          return
        }
        const tousLesTickets = await ticketService.recupererTickets(utilisateur)
        if (composantActif) {
          setEvenement(donnees)
          setTicketsAssocies(
            tousLesTickets.filter(
              (ticket) =>
                Number(ticket.evenementId) === Number(id) &&
                peutConsulterTicket(utilisateur, ticket),
            ),
          )
        }
      } catch (err) {
        if (composantActif) {
          if (err?.accesRefuse || err?.status === 403) {
            setAccesRefuse(true)
          } else {
            setErreur(err.message || t('evenements.erreurChargementDetail'))
          }
        }
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerDetail()
    return () => {
      composantActif = false
    }
  }, [id, utilisateur, t])

  async function enregistrerModification(valeurs) {
    if (!peutGerer) return
    setEnregistrementEnCours(true)
    try {
      const modifie = await eventService.modifierEvenement(evenement.id, valeurs, utilisateur)
      setEvenement((actuel) => ({ ...actuel, ...modifie }))
      setFormulaireOuvert(false)
      toast.succes(t('evenements.toastModifDetail'))
    } catch (err) {
      toast.erreur(err.message || t('evenements.erreurModification'))
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  async function confirmerArchivage() {
    if (!peutGerer) return
    setArchivageEnCours(true)
    try {
      const archive = await eventService.archiverEvenement(evenement.id, utilisateur)
      setEvenement((actuel) => ({ ...actuel, ...archive }))
      setConfirmationArchivage(false)
      toast.succes(t('evenements.toastArchive', { titre: archive.titre }))
    } catch (err) {
      toast.erreur(err.message || t('evenements.erreurArchivage'))
    } finally {
      setArchivageEnCours(false)
    }
  }

  if (accesRefuse || (evenement && !peutConsulterEvenement(utilisateur, evenement))) {
    return <Navigate to="/acces-refuse" replace state={{ cheminRefuse: `/evenements/${id}` }} />
  }

  if (chargement) {
    return (
      <Carte>
        <Squelette largeur="45%" hauteur="1.5rem" className="mb-3" />
        <Squelette hauteur="0.95rem" className="mb-2" />
        <Squelette largeur="80%" hauteur="0.95rem" className="mb-4" />
        <Squelette hauteur="180px" />
      </Carte>
    )
  }

  if (erreur || !evenement) {
    return (
      <Carte>
        <EtatVide
          icone={CalendarX2}
          titre={t('evenements.introuvableTitre')}
          message={erreur || t('evenements.introuvableMsg')}
          action={
            <Button asChild>
              <Link to="/evenements" className="no-underline">
                {t('evenements.retourEvenements')}
              </Link>
            </Button>
          }
        />
      </Carte>
    )
  }

  const metadonnees = [
    {
      icone: CalendarDays,
      libelle: t('evenements.dateDebut'),
      valeur: formaterDateHeure(evenement.dateDebut, langue),
    },
    {
      icone: CalendarCheck2,
      libelle: t('evenements.dateFin'),
      valeur: formaterDateHeure(evenement.dateFin, langue),
    },
    { icone: MapPin, libelle: t('evenements.colLieu'), valeur: evenement.lieu },
    {
      icone: UserCheck,
      libelle: t('evenements.colOrganisateur'),
      valeur: evenement.organisateurNom,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
          <Link to="/evenements" className="no-underline">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            {t('evenements.retourEvenements')}
          </Link>
        </Button>
      </div>

      <EnTetePage titre={evenement.titre} description={evenement.lieu}>
        {!evenement.archive && (
          <Button asChild>
            <Link to={`/tickets?evenement=${evenement.id}&creer=1`} className="no-underline">
              <PlusCircle className="size-4" aria-hidden="true" />
              {t('evenements.signalerIncident')}
            </Link>
          </Button>
        )}

        {peutGerer && !evenement.archive && (
          <>
            <Button type="button" variant="outline" onClick={() => setFormulaireOuvert(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              {t('commun.modifier')}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmationArchivage(true)}
            >
              <Archive className="size-4" aria-hidden="true" />
              {t('commun.archiver')}
            </Button>
          </>
        )}
      </EnTetePage>

      {evenement.archive && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300"
        >
          <Archive className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t('evenements.bandeauArchive')}</span>
        </div>
      )}

      {/* Informations générales */}
      <Carte
        titre={t('evenements.infosGenerales')}
        actions={<BadgeStatutEvenement evenement={evenement} />}
      >
        <p className="mb-5 mt-0 text-sm text-foreground/90 leading-relaxed">
          {evenement.description}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metadonnees.map((meta) => {
            const Icone = meta.icone
            return (
              <div
                key={meta.libelle}
                className="flex items-start gap-3 rounded-xl bg-muted/35 p-3.5 ring-1 ring-inset ring-border/70"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icone className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">{meta.libelle}</div>
                  <div className="mt-0.5 text-xs font-semibold text-foreground tabular-nums">
                    {meta.valeur}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Carte>

      {/* Tickets associés */}
      <Carte
        titre={t('evenements.ticketsAssocies', { count: ticketsAssocies.length })}
        delai="100ms"
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={`/tickets?evenement=${evenement.id}`} className="no-underline">
              {t('evenements.ouvrirDansTickets')}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        {ticketsAssocies.length === 0 ? (
          <EtatVide
            icone={Ticket}
            titre={t('evenements.aucunTicketSignale')}
            message={t('evenements.aucunTicketSignaleMsg')}
            action={
              !evenement.archive ? (
                <Button asChild size="sm">
                  <Link to={`/tickets?evenement=${evenement.id}&creer=1`} className="no-underline">
                    <PlusCircle className="size-4" aria-hidden="true" />
                    {t('evenements.signalerIncident')}
                  </Link>
                </Button>
              ) : null
            }
          />
        ) : (
          <TableauAnime
            colonnes={colonnesTickets}
            lignes={ticketsAssocies}
            cleLigne={(ticket) => ticket.id}
            rendreLigne={(ticket) => (
              <>
                <TableCell className="whitespace-nowrap font-mono text-xs font-semibold">
                  <Link
                    to={`/tickets/${ticket.id}`}
                    className="text-primary no-underline hover:underline"
                  >
                    {ticket.reference}
                  </Link>
                </TableCell>
                <TableCell className="min-w-[200px] font-medium">{ticket.titre}</TableCell>
                <TableCell className="whitespace-nowrap">
                  <BadgePriorite priorite={ticket.priorite} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <BadgeStatutTicket statut={ticket.statut} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {ticket.technicienNom || ticket.technicien || (
                    <span className="italic text-muted-foreground">{t('commun.nonAffecte')}</span>
                  )}
                </TableCell>
              </>
            )}
          />
        )}
      </Carte>

      {formulaireOuvert && (
        <FormulaireEvenement
          key={evenement.id}
          ouverte={formulaireOuvert}
          evenementInitial={evenement}
          enCours={enregistrementEnCours}
          onFermer={() => {
            if (!enregistrementEnCours) setFormulaireOuvert(false)
          }}
          onValider={enregistrerModification}
        />
      )}

      <ModaleConfirmation
        ouverte={confirmationArchivage}
        titre={t('evenements.confirmArchiverTitre')}
        message={t('evenements.confirmArchiverDetailMsg', { titre: evenement.titre })}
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

export default PageDetailEvenement
