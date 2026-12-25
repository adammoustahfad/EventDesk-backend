import { useState } from 'react'
import BoutonChargement from '@/components/common/BoutonChargement'
import Modale from '@/components/common/Modale'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { recupererTransitionsPossibles, traduireTransitionWorkflow } from '@/utils/workflow'
import BadgeStatutTicket from './BadgeStatutTicket'

/**
 * Actions du workflow d'un ticket.
 * En mode `compact = true`, s'intègre directement dans le panneau latéral sticky
 * de la page détail ticket.
 */
function ActionsWorkflow({
  ticket,
  utilisateur,
  enCours = false,
  compact = false,
  onChangerStatut,
}) {
  const { langue, t } = useLangue()
  const [transitionAConfirmer, setTransitionAConfirmer] = useState(null)
  const [motif, setMotif] = useState('')
  const [erreurMotif, setErreurMotif] = useState('')

  const transitions = recupererTransitionsPossibles(ticket, utilisateur).map((transition) =>
    traduireTransitionWorkflow(transition, langue),
  )

  function lancerTransition(transition) {
    if (!transition.demanderConfirmation) {
      onChangerStatut(transition.vers, '')
      return
    }
    setMotif('')
    setErreurMotif('')
    setTransitionAConfirmer(transition)
  }

  async function confirmerTransition(evenement) {
    evenement.preventDefault()
    if (!transitionAConfirmer) return

    if (transitionAConfirmer.motifObligatoire && !motif.trim()) {
      setErreurMotif(t('workflow.errMotifObligatoire'))
      return
    }

    const cible = transitionAConfirmer.vers
    await onChangerStatut(cible, motif)
    setTransitionAConfirmer(null)
    setMotif('')
    setErreurMotif('')
  }

  function fermerModale() {
    if (enCours) return
    setTransitionAConfirmer(null)
    setMotif('')
    setErreurMotif('')
  }

  const listeBoutons =
    transitions.length === 0 ? (
      <p className="m-0 text-xs italic text-muted-foreground">
        {t('workflow.aucuneTransition')}
      </p>
    ) : (
      <div className={cn(compact ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-2')}>
        {transitions.map((transition) => {
          const Icone = transition.icone
          return (
            <BoutonChargement
              key={transition.cle}
              size="sm"
              variant={transition.variante ?? 'default'}
              className={cn(compact && 'w-full justify-center')}
              chargement={enCours && !transitionAConfirmer}
              disabled={enCours}
              title={transition.description}
              onClick={() => lancerTransition(transition)}
            >
              {Icone && <Icone className="size-3.5" aria-hidden="true" />}
              {transition.libelle}
            </BoutonChargement>
          )
        })}
      </div>
    )

  return (
    <>
      {compact ? (
        <div className="space-y-2.5">{listeBoutons}</div>
      ) : (
        <Card className="anim-apparition py-0">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t('workflow.statutActuel')}
              </span>
              <BadgeStatutTicket statut={ticket.statut} />
            </div>
            {listeBoutons}
          </CardContent>
        </Card>
      )}

      {/* Modale de confirmation avec motif optionnel ou obligatoire (ex. réouverture) */}
      <Modale
        ouverte={Boolean(transitionAConfirmer)}
        titre={transitionAConfirmer?.titreConfirmation ?? t('workflow.confirmerChangement')}
        onFermer={fermerModale}
        pied={
          <>
            <Button type="button" variant="outline" disabled={enCours} onClick={fermerModale}>
              {t('commun.annuler')}
            </Button>
            <BoutonChargement
              type="submit"
              form="formulaire-transition-workflow"
              variant={transitionAConfirmer?.variante ?? 'default'}
              chargement={enCours}
            >
              {enCours
                ? t('workflow.validationEnCours')
                : (transitionAConfirmer?.libelle ?? t('commun.confirmer'))}
            </BoutonChargement>
          </>
        }
      >
        <form
          id="formulaire-transition-workflow"
          onSubmit={confirmerTransition}
          noValidate
          className="space-y-4"
        >
          <p className="m-0 text-sm text-foreground/90 leading-relaxed">
            {transitionAConfirmer?.messageConfirmation}
          </p>

          {(transitionAConfirmer?.motifObligatoire || transitionAConfirmer?.motifOptionnel) && (
            <div className="space-y-1.5">
              <Label htmlFor="workflow-motif">{transitionAConfirmer.libelleMotif}</Label>
              <Textarea
                id="workflow-motif"
                rows={3}
                placeholder={t('workflow.placeholderMotif')}
                value={motif}
                disabled={enCours}
                aria-invalid={Boolean(erreurMotif)}
                onChange={(e) => {
                  setMotif(e.target.value)
                  if (erreurMotif) setErreurMotif('')
                }}
              />
              {erreurMotif && (
                <p className="m-0 text-xs font-medium text-destructive">{erreurMotif}</p>
              )}
            </div>
          )}
        </form>
      </Modale>
    </>
  )
}

export default ActionsWorkflow
