import { memo, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useLangue } from '@/hooks/useLangue'
import { DICTIONNAIRES, obtenirLocalePourLangue } from '@/i18n/traduction'
import { cn } from '@/lib/utils'
import { determinerStatutEvenement, formaterPlageDates } from '@/utils/formatDate'
import BadgeStatutEvenement from './BadgeStatutEvenement'

// Normalise une date à minuit locale pour comparer proprement les jours calendaires.
function debutJourLocal(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

// Vérifie si un événement couvre une journée donnée.
function evenementActifLeJour(evenement, dateJour) {
  const debut = new Date(evenement.dateDebut)
  const fin = new Date(evenement.dateFin)
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime())) return false

  const jourMs = debutJourLocal(dateJour).getTime()
  const debutMs = debutJourLocal(debut).getTime()
  const finMs = debutJourLocal(fin).getTime()
  return jourMs >= debutMs && jourMs <= finMs
}

const STYLES_PASTILLE_STATUT = {
  EN_COURS:
    'border-emerald-500/30 bg-emerald-500/12 text-emerald-800 hover:bg-emerald-500/20 dark:text-emerald-300',
  A_VENIR:
    'border-primary/25 bg-primary/10 text-primary hover:bg-primary/18 dark:text-indigo-300',
  TERMINE:
    'border-border bg-muted/70 text-muted-foreground hover:bg-muted',
  ARCHIVE:
    'border-amber-500/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/18 dark:text-amber-300',
}

/**
 * Vue calendrier mensuelle des événements.
 * Affiche chaque événement sur ses jours correspondants avec un badge indiquant
 * le nombre de tickets ouverts, et propose une liste mobile lisible sous 768 px.
 */
function VueCalendrierEvenements({ evenements = [] }) {
  const { langue, t } = useLangue()
  const [moisCourant, setMoisCourant] = useState(() => {
    const maintenant = new Date()
    return new Date(maintenant.getFullYear(), maintenant.getMonth(), 1)
  })

  const [aujourdhuiCle] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  })

  const joursSemaine = DICTIONNAIRES[langue]?.evenements?.calendrierJours ?? DICTIONNAIRES.fr.evenements.calendrierJours

  // Construit les 35 ou 42 cases de la grille mensuelle (du lundi au dimanche).
  const cellulesMois = useMemo(() => {
    const annee = moisCourant.getFullYear()
    const mois = moisCourant.getMonth()
    const premierJour = new Date(annee, mois, 1)
    const dernierJour = new Date(annee, mois + 1, 0)

    // Convertit dimanche=0..samedi=6 vers lundi=0..dimanche=6.
    const decalageDebut = (premierJour.getDay() + 6) % 7
    const totalJoursMois = dernierJour.getDate()
    const nombreCellules = Math.ceil((decalageDebut + totalJoursMois) / 7) * 7

    return Array.from({ length: nombreCellules }, (_, index) => {
      const date = new Date(annee, mois, 1 - decalageDebut + index)
      const estDansMois = date.getMonth() === mois
      const cle = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      const evenementsDuJour = evenements.filter((evt) => evenementActifLeJour(evt, date))

      return {
        cle,
        date,
        estDansMois,
        estAujourdhui: cle === aujourdhuiCle,
        evenementsDuJour,
      }
    })
  }, [moisCourant, evenements, aujourdhuiCle])

  // Liste filtrée sur le mois affiché (utile pour la vue compacte sur mobile).
  const evenementsDuMois = useMemo(() => {
    const debutMois = new Date(moisCourant.getFullYear(), moisCourant.getMonth(), 1)
    const finMois = new Date(moisCourant.getFullYear(), moisCourant.getMonth() + 1, 0, 23, 59, 59)
    return evenements.filter((evt) => {
      const debut = new Date(evt.dateDebut)
      const fin = new Date(evt.dateFin)
      return fin >= debutMois && debut <= finMois
    })
  }, [evenements, moisCourant])

  const libelleMois = useMemo(
    () =>
      new Intl.DateTimeFormat(obtenirLocalePourLangue(langue), {
        month: 'long',
        year: 'numeric',
      }).format(moisCourant),
    [langue, moisCourant],
  )

  function allerMoisPrecedent() {
    setMoisCourant((actuel) => new Date(actuel.getFullYear(), actuel.getMonth() - 1, 1))
  }

  function allerMoisSuivant() {
    setMoisCourant((actuel) => new Date(actuel.getFullYear(), actuel.getMonth() + 1, 1))
  }

  function revenirAujourdhui() {
    const maintenant = new Date()
    setMoisCourant(new Date(maintenant.getFullYear(), maintenant.getMonth(), 1))
  }

  return (
    <Carte
      titre={<span className="capitalize">{libelleMois}</span>}
      actions={
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs"
            onClick={revenirAujourdhui}
          >
            {t('evenements.calendrierAujourdhui')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={t('evenements.calendrierMoisPrec')}
            onClick={allerMoisPrecedent}
          >
            <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label={t('evenements.calendrierMoisSuiv')}
            onClick={allerMoisSuivant}
          >
            <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
          </Button>
        </div>
      }
    >
      {/* Grille mensuelle desktop / tablette (>= md) */}
      <div className="hidden md:block">
        <div className="grid grid-cols-7 border-b border-border/80 pb-2 text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {joursSemaine.map((jour) => (
            <div key={jour}>{jour}</div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {cellulesMois.map((cellule) => (
            <div
              key={cellule.cle}
              className={cn(
                'flex min-h-[112px] flex-col rounded-xl border p-2 transition-colors',
                cellule.estDansMois
                  ? 'border-border/70 bg-card'
                  : 'border-border/40 bg-muted/25 opacity-60',
                cellule.estAujourdhui && 'ring-2 ring-primary/50 border-primary/40',
              )}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span
                  className={cn(
                    'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                    cellule.estAujourdhui
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground/85',
                  )}
                >
                  {cellule.date.getDate()}
                </span>
              </div>

              <div className="flex flex-col gap-1">
                {cellule.evenementsDuJour.slice(0, 3).map((evt) => {
                  const statut = determinerStatutEvenement(evt)
                  const ouverts = evt.ticketsOuverts ?? 0
                  return (
                    <Link
                      key={evt.id}
                      to={`/evenements/${evt.id}`}
                      title={`${evt.titre} — ${t('commun.palette.ticketsOuverts', { count: ouverts })}`}
                      className={cn(
                        'flex items-center justify-between gap-1 rounded-md border px-1.5 py-1 text-[11px] font-medium no-underline transition-colors',
                        STYLES_PASTILLE_STATUT[statut] ?? STYLES_PASTILLE_STATUT.A_VENIR,
                      )}
                    >
                      <span className="truncate">{evt.titre}</span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-bold tabular-nums">
                        <Ticket className="size-2.5" aria-hidden="true" />
                        {ouverts}
                      </span>
                    </Link>
                  )
                })}
                {cellule.evenementsDuJour.length > 3 && (
                  <span className="px-1 text-[10px] font-medium text-muted-foreground">
                    {t('evenements.calendrierAutres', { count: cellule.evenementsDuJour.length - 3 })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Liste mensuelle lisible sur mobile (< md) sans débordement horizontal */}
      <div className="space-y-2.5 md:hidden">
        {evenementsDuMois.length === 0 ? (
          <p className="m-0 py-6 text-center text-xs text-muted-foreground">
            {t('evenements.calendrierAucunMois')}
          </p>
        ) : (
          evenementsDuMois.map((evt) => {
            const ouverts = evt.ticketsOuverts ?? 0
            return (
              <Link
                key={evt.id}
                to={`/evenements/${evt.id}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-muted/20 p-3 no-underline transition-colors hover:border-primary/35 hover:bg-accent/30"
              >
                <div className="min-w-0 space-y-1">
                  <div className="truncate text-sm font-semibold text-foreground">{evt.titre}</div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {formaterPlageDates(evt.dateDebut, evt.dateFin, langue)}
                  </div>
                  <BadgeStatutEvenement evenement={evt} />
                </div>

                <Badge variant="default" className="shrink-0 tabular-nums">
                  <Ticket className="size-3" aria-hidden="true" />
                  {ouverts > 1
                    ? t('evenements.calendrierOuvertPlur', { count: ouverts })
                    : t('evenements.calendrierOuvertSing', { count: ouverts })}
                </Badge>
              </Link>
            )
          })
        )}
      </div>
    </Carte>
  )
}

export default memo(VueCalendrierEvenements)
