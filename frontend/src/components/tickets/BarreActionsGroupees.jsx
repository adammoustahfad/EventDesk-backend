import { useMemo, useState } from 'react'
import { CheckSquare, GitBranch, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import { ORDRE_WORKFLOW, STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'
import { estTransitionAutorisee } from '@/utils/workflow'

/**
 * Barre contextuelle d'actions groupées (Bulk actions) affichée au-dessus du tableau
 * lorsque l'utilisateur a sélectionné au moins un ticket.
 *
 * Respecte strictement les règles métier :
 * - Réaffectation réservée à l'Organisateur et à l'Administrateur (hors tickets clôturés).
 * - Changement de statut limité aux transitions autorisées par workflow.js pour le rôle courant.
 */
function BarreActionsGroupees({
  ticketsSelectionnes = [],
  utilisateur,
  peutAffecter = false,
  techniciens = [],
  actionEnCours = false,
  onDemanderChangementStatut,
  onDemanderAffectation,
  onDeselectionnerTout,
}) {
  const { langue, t } = useLangue()
  const [statutCible, setStatutCible] = useState('')
  const [technicienCible, setTechnicienCible] = useState('')

  // Calcule uniquement les statuts vers lesquels au moins 1 ticket sélectionné peut légalement transiter.
  const statutsDisponibles = useMemo(() => {
    return ORDRE_WORKFLOW.map((statut) => {
      const eligibles = ticketsSelectionnes.filter((ticket) =>
        estTransitionAutorisee(ticket, statut, utilisateur),
      )
      return { statut, nombreEligibles: eligibles.length }
    }).filter((item) => item.nombreEligibles > 0)
  }, [ticketsSelectionnes, utilisateur])

  const nombreAffectables = useMemo(
    () =>
      ticketsSelectionnes.filter(
        (ticket) => !ticket.archive && ticket.statut !== STATUTS_TICKET.CLOTURE,
      ).length,
    [ticketsSelectionnes],
  )

  if (ticketsSelectionnes.length === 0) return null

  const statutSelectionneValide = statutsDisponibles.some((s) => s.statut === statutCible)

  return (
    <div
      role="region"
      aria-label={t('tickets.actionsGroupeesRegion')}
      className="no-print anim-apparition-rapide flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/[0.06] px-4 py-3 dark:bg-primary/12"
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
        <CheckSquare className="size-4 text-primary" aria-hidden="true" />
        <span>
          {ticketsSelectionnes.length > 1
            ? t('tickets.selectionPlur', { count: ticketsSelectionnes.length })
            : t('tickets.selectionSing', { count: ticketsSelectionnes.length })}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground"
          disabled={actionEnCours}
          onClick={onDeselectionnerTout}
        >
          <X className="size-3.5" aria-hidden="true" />
          {t('commun.annuler')}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Action groupée 1 : Changement de statut (strictement filtré par workflow.js) */}
        {statutsDisponibles.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Select
              value={statutSelectionneValide ? statutCible : ''}
              onValueChange={setStatutCible}
              disabled={actionEnCours}
            >
              <SelectTrigger
                aria-label={t('tickets.statutCibleLabel')}
                className="h-8 w-[180px] bg-card text-xs"
              >
                <SelectValue placeholder={t('tickets.changerStatutPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {statutsDisponibles.map(({ statut, nombreEligibles }) => (
                  <SelectItem key={statut} value={statut} className="text-xs">
                    {obtenirLibelleStatut(statut, langue)} (
                    {nombreEligibles > 1
                      ? t('tickets.eligiblePlur', { count: nombreEligibles })
                      : t('tickets.eligibleSing', { count: nombreEligibles })}
                    )
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 bg-card text-xs"
              disabled={!statutSelectionneValide || actionEnCours}
              onClick={() => {
                onDemanderChangementStatut(statutCible)
                setStatutCible('')
              }}
            >
              <GitBranch className="size-3.5" aria-hidden="true" />
              {t('tickets.appliquer')}
            </Button>
          </div>
        )}

        {/* Action groupée 2 : Réaffectation à un technicien (Organisateur / Admin) */}
        {peutAffecter && techniciens.length > 0 && nombreAffectables > 0 && (
          <div className="flex items-center gap-1.5">
            <Select
              value={technicienCible}
              onValueChange={setTechnicienCible}
              disabled={actionEnCours}
            >
              <SelectTrigger
                aria-label={t('tickets.technicienMasseLabel')}
                className="h-8 w-[190px] bg-card text-xs"
              >
                <SelectValue placeholder={t('tickets.affecterTechnicienPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {techniciens.map((tech) => (
                  <SelectItem key={tech.id} value={String(tech.id)} className="text-xs">
                    {tech.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs"
              disabled={!technicienCible || actionEnCours}
              onClick={() => {
                onDemanderAffectation(Number(technicienCible))
                setTechnicienCible('')
              }}
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              {t('tickets.affecter')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default BarreActionsGroupees
