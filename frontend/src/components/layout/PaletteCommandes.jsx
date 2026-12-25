import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CornerDownLeft,
  Moon,
  Plus,
  Search,
  Sun,
  Ticket,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'
import { obtenirLibelleStatut } from '@/utils/constantes'
import { recupererMenuPourRole } from '@/utils/navigation'
import {
  peutConsulterEvenement,
  peutConsulterEvenements,
  peutConsulterTicket,
  peutCreerTicket,
  peutGererEvenements,
} from '@/utils/permissions'

export const EVENEMENT_OUVRIR_PALETTE = 'eventdesk:ouvrir-palette'

/**
 * Palette de commandes globale (raccourci Ctrl+K / Cmd+K) localisée FR / EN.
 */
function PaletteCommandes() {
  const { utilisateur } = useAuth()
  const { theme, basculerTheme } = useTheme()
  const { langue, t } = useLangue()
  const naviguer = useNavigate()

  const [ouverte, setOuverte] = useState(false)
  const [requete, setRequete] = useState('')
  const [indexActif, setIndexActif] = useState(0)
  const [tickets, setTickets] = useState([])
  const [evenements, setEvenements] = useState([])
  const [chargementDonnees, setChargementDonnees] = useState(false)

  const champRef = useRef(null)

  useEffect(() => {
    function gererClavierGlobal(evenement) {
      if ((evenement.ctrlKey || evenement.metaKey) && evenement.key.toLowerCase() === 'k') {
        evenement.preventDefault()
        setRequete('')
        setIndexActif(0)
        setOuverte((etat) => !etat)
      }
    }

    function gererOuvertureManuelle() {
      setRequete('')
      setIndexActif(0)
      setOuverte(true)
    }

    window.addEventListener('keydown', gererClavierGlobal)
    window.addEventListener(EVENEMENT_OUVRIR_PALETTE, gererOuvertureManuelle)
    return () => {
      window.removeEventListener('keydown', gererClavierGlobal)
      window.removeEventListener(EVENEMENT_OUVRIR_PALETTE, gererOuvertureManuelle)
    }
  }, [])

  useEffect(() => {
    if (!ouverte || !utilisateur) return undefined

    let actif = true

    async function chargerDonneesPalette() {
      setChargementDonnees(true)
      const peutLireEvenements = peutConsulterEvenements(utilisateur)
      const [{ default: ticketService }, moduleEvenement] = await Promise.all([
        import('@/services/ticketService'),
        peutLireEvenements ? import('@/services/eventService') : Promise.resolve(null),
      ])
      const [listeTickets, listeEvenements] = await Promise.all([
        ticketService.recupererTickets(utilisateur).catch(() => []),
        moduleEvenement
          ? moduleEvenement.default.recupererEvenements(utilisateur).catch(() => [])
          : Promise.resolve([]),
      ])
      if (!actif) return
      // Défense en profondeur : n'expose jamais un ticket ou un événement hors périmètre du rôle.
      setTickets(
        listeTickets.filter((item) => !item.archive && peutConsulterTicket(utilisateur, item)),
      )
      setEvenements(
        listeEvenements.filter((evt) => !evt.archive && peutConsulterEvenement(utilisateur, evt)),
      )
      setChargementDonnees(false)
    }

    chargerDonneesPalette()
    return () => {
      actif = false
    }
  }, [ouverte, utilisateur])

  const elementsFiltres = useMemo(() => {
    if (!utilisateur) return []

    const terme = requete.trim().toLowerCase()
    const autoriseCreationTicket = peutCreerTicket(utilisateur)
    const peutGererEvents = peutGererEvenements(utilisateur)

    const pagesMenu = recupererMenuPourRole(utilisateur.role, langue).flatMap((section) =>
      section.elements.map((element) => ({
        id: `page-${element.chemin}`,
        groupe: t('commun.palette.groupeNavigation'),
        libelle: element.libelle,
        sousTitre: element.chemin,
        icone: element.icone,
        action: () => naviguer(element.chemin),
      })),
    )
    pagesMenu.push({
      id: 'page-notifications',
      groupe: t('commun.palette.groupeNavigation'),
      libelle: t('commun.palette.centreNotifications'),
      sousTitre: '/notifications',
      icone: Bell,
      action: () => naviguer('/notifications'),
    })

    const actionsRapides = []
    if (autoriseCreationTicket) {
      actionsRapides.push({
        id: 'action-creer-ticket',
        groupe: t('commun.palette.groupeActions'),
        libelle: t('commun.palette.creerTicket'),
        sousTitre: t('commun.palette.creerTicketDesc'),
        icone: Plus,
        action: () => naviguer('/tickets?creer=1'),
      })
    }
    if (peutGererEvents) {
      actionsRapides.push({
        id: 'action-creer-evenement',
        groupe: t('commun.palette.groupeActions'),
        libelle: t('commun.palette.creerEvenement'),
        sousTitre: t('commun.palette.creerEvenementDesc'),
        icone: Plus,
        action: () => naviguer('/evenements?creer=1'),
      })
    }
    actionsRapides.push({
      id: 'action-theme',
      groupe: t('commun.palette.groupeActions'),
      libelle:
        theme === 'sombre' ? t('commun.palette.passerClair') : t('commun.palette.passerSombre'),
      sousTitre: t('commun.palette.apparenceDesc'),
      icone: theme === 'sombre' ? Sun : Moon,
      action: () => basculerTheme(),
    })

    const ticketsTrouves = tickets
      .filter((item) => {
        if (!terme) return true
        return `${item.reference} ${item.titre} ${item.evenementTitre} ${item.demandeurNom}`
          .toLowerCase()
          .includes(terme)
      })
      .slice(0, 5)
      .map((item) => ({
        id: `ticket-${item.id}`,
        groupe: t('commun.palette.groupeTickets'),
        libelle: `${item.reference} — ${item.titre}`,
        sousTitre: `${item.evenementTitre} · ${obtenirLibelleStatut(item.statut, langue)}`,
        icone: Ticket,
        action: () => naviguer(`/tickets/${item.id}`),
      }))

    const evenementsTrouves = evenements
      .filter((evt) => {
        if (!terme) return true
        return `${evt.titre} ${evt.lieu} ${evt.organisateurNom}`.toLowerCase().includes(terme)
      })
      .slice(0, 4)
      .map((evt) => ({
        id: `evenement-${evt.id}`,
        groupe: t('commun.palette.groupeEvenements'),
        libelle: evt.titre,
        sousTitre: `${evt.lieu} · ${t('commun.palette.ticketsOuverts', { count: evt.ticketsOuverts ?? 0 })}`,
        icone: CalendarDays,
        action: () => naviguer(`/evenements/${evt.id}`),
      }))

    const filtrerTexte = (liste) =>
      terme
        ? liste.filter((item) =>
            `${item.libelle} ${item.sousTitre}`.toLowerCase().includes(terme),
          )
        : liste

    return [
      ...filtrerTexte(actionsRapides),
      ...filtrerTexte(pagesMenu),
      ...ticketsTrouves,
      ...evenementsTrouves,
    ]
  }, [utilisateur, requete, tickets, evenements, theme, basculerTheme, naviguer, langue, t])

  const indexValide = Math.min(indexActif, Math.max(0, elementsFiltres.length - 1))

  function executerElement(element) {
    if (!element) return
    setOuverte(false)
    element.action()
  }

  function gererTouchesListe(evenement) {
    if (evenement.key === 'ArrowDown') {
      evenement.preventDefault()
      setIndexActif((actuel) => (elementsFiltres.length ? (actuel + 1) % elementsFiltres.length : 0))
    } else if (evenement.key === 'ArrowUp') {
      evenement.preventDefault()
      setIndexActif((actuel) =>
        elementsFiltres.length ? (actuel - 1 + elementsFiltres.length) % elementsFiltres.length : 0,
      )
    } else if (evenement.key === 'Enter' && elementsFiltres[indexValide]) {
      evenement.preventDefault()
      executerElement(elementsFiltres[indexValide])
    }
  }

  const groupesAffiches = useMemo(() => {
    const map = new Map()
    elementsFiltres.forEach((element, idxGlobal) => {
      if (!map.has(element.groupe)) map.set(element.groupe, [])
      map.get(element.groupe).push({ ...element, idxGlobal })
    })
    return Array.from(map.entries())
  }, [elementsFiltres])

  return (
    <Dialog open={ouverte} onOpenChange={setOuverte}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          champRef.current?.focus()
        }}
        className="max-w-xl gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">{t('commun.palette.titre')}</DialogTitle>
        <DialogDescription className="sr-only">{t('commun.palette.description')}</DialogDescription>

        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={champRef}
            type="search"
            value={requete}
            onChange={(e) => {
              setRequete(e.target.value)
              setIndexActif(0)
            }}
            onKeyDown={gererTouchesListe}
            placeholder={t('commun.palette.placeholder')}
            aria-label={t('commun.palette.rechercheLabel')}
            className="w-full border-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            {t('commun.palette.echap')}
          </kbd>
        </div>

        <div
          className="max-h-[380px] overflow-y-auto p-2"
          role="listbox"
          aria-label={t('commun.palette.resultatsLabel')}
        >
          {chargementDonnees && elementsFiltres.length === 0 ? (
            <p className="m-0 py-8 text-center text-xs text-muted-foreground">
              {t('commun.palette.chargement')}
            </p>
          ) : groupesAffiches.length === 0 ? (
            <p className="m-0 py-8 text-center text-xs text-muted-foreground">
              {t('commun.palette.aucunResultat', { requete })}
            </p>
          ) : (
            groupesAffiches.map(([nomGroupe, items]) => (
              <div key={nomGroupe} className="mb-2 last:mb-0">
                <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {nomGroupe}
                </div>
                {items.map((item) => {
                  const Icone = item.icone
                  const estActif = item.idxGlobal === indexValide
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={estActif}
                      onMouseEnter={() => setIndexActif(item.idxGlobal)}
                      onClick={() => executerElement(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-lg border-0 px-2.5 py-2 text-start transition-colors cursor-pointer outline-none',
                        estActif
                          ? 'bg-accent text-accent-foreground'
                          : 'bg-transparent text-foreground hover:bg-muted/60',
                      )}
                    >
                      <Icone
                        className={cn(
                          'size-4 shrink-0',
                          estActif ? 'text-primary' : 'text-muted-foreground',
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold">{item.libelle}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {item.sousTitre}
                        </span>
                      </span>
                      {estActif && (
                        <CornerDownLeft
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border/80 bg-muted/25 px-4 py-2 text-[11px] text-muted-foreground">
          <span>{t('commun.palette.aideClavier')}</span>
          <span className="font-mono">Ctrl + K</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PaletteCommandes
