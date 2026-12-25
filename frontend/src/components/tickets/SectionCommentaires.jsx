import { useRef, useState } from 'react'
import { EyeOff, Lock, MessageSquare, Send, Sparkles } from 'lucide-react'
import BoutonChargement from '@/components/common/BoutonChargement'
import EtatVide from '@/components/common/EtatVide'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { STATUTS_TICKET, obtenirLibelleRole } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { calculerInitiales } from '@/utils/formatTexte'
import { peutVoirNotesInternes } from '@/utils/permissions'

// Clés i18n des réponses rapides (réservées à l'équipe support : jamais visibles pour le Client).
const CLES_REPONSES_RAPIDES_EQUIPE = [
  {
    cle: 'prise-en-charge',
    cleLibelle: 'tickets.reponsesRapides.priseEnChargeLibelle',
    cleTexte: 'tickets.reponsesRapides.priseEnChargeTexte',
  },
  {
    cle: 'precision',
    cleLibelle: 'tickets.reponsesRapides.precisionLibelle',
    cleTexte: 'tickets.reponsesRapides.precisionTexte',
  },
  {
    cle: 'intervention-site',
    cleLibelle: 'tickets.reponsesRapides.interventionSiteLibelle',
    cleTexte: 'tickets.reponsesRapides.interventionSiteTexte',
  },
  {
    cle: 'resolution-validation',
    cleLibelle: 'tickets.reponsesRapides.resolutionValidationLibelle',
    cleTexte: 'tickets.reponsesRapides.resolutionValidationTexte',
  },
]

/**
 * Affiche le fil de discussion d'un ticket et le formulaire d'ajout.
 *
 * RÈGLE DE CONFIDENTIALITÉ (§3.3) :
 * - Les notes internes ne sont JAMAIS visibles ni créables par le Client / Participant.
 * - Les Techniciens, Organisateurs et Administrateurs peuvent filtrer et choisir
 *   entre « Commentaire public » et « Note interne (équipe uniquement) ».
 * - Un ticket clôturé ou archivé verrouille l'ajout de nouveaux messages.
 */
function SectionCommentaires({
  ticket,
  utilisateur,
  commentaires = [],
  envoiEnCours = false,
  onAjouterCommentaire,
}) {
  const { langue, t } = useLangue()
  const autoriseNotesInternes = peutVoirNotesInternes(utilisateur)
  const estVerrouille = ticket.statut === STATUTS_TICKET.CLOTURE || ticket.archive

  const [filtreType, setFiltreType] = useState('TOUS')
  const [contenu, setContenu] = useState('')
  const [estInterne, setEstInterne] = useState(false)
  const [erreur, setErreur] = useState('')
  const champMessageRef = useRef(null)

  function insererReponseRapide(texteModele) {
    setContenu((actuel) => (actuel.trim() ? `${actuel.trim()}\n\n${texteModele}` : texteModele))
    if (erreur) setErreur('')
    champMessageRef.current?.focus()
  }

  // Double sécurité côté interface : même si une note interne arrivait, on la masque au Client.
  const commentairesAutorises = autoriseNotesInternes
    ? commentaires
    : commentaires.filter((c) => !c.estInterne)

  const commentairesFiltres = commentairesAutorises.filter((c) => {
    if (!autoriseNotesInternes || filtreType === 'TOUS') return true
    return filtreType === 'INTERNES' ? c.estInterne : !c.estInterne
  })

  const nombreInternes = commentairesAutorises.filter((c) => c.estInterne).length
  const nombrePublics = commentairesAutorises.length - nombreInternes

  async function gererEnvoi(evenement) {
    evenement.preventDefault()
    if (!contenu.trim()) {
      setErreur(t('tickets.errCommentaireVide'))
      return
    }
    setErreur('')
    const reussi = await onAjouterCommentaire(contenu, autoriseNotesInternes && estInterne)
    if (reussi) {
      setContenu('')
    }
  }

  return (
    <div className="space-y-4">
      {/* Filtre Tous / Publics / Notes internes (visible uniquement hors Client) */}
      {autoriseNotesInternes && commentairesAutorises.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={t('tickets.commentairesFiltreLabel')}
            className="inline-flex flex-wrap items-center rounded-xl border border-border bg-muted/40 p-1"
          >
            {[
              {
                cle: 'TOUS',
                libelle: t('tickets.commentairesTous', { count: commentairesAutorises.length }),
              },
              {
                cle: 'PUBLICS',
                libelle: t('tickets.commentairesPublics', { count: nombrePublics }),
              },
              {
                cle: 'INTERNES',
                libelle: t('tickets.commentairesInternes', { count: nombreInternes }),
              },
            ].map((option) => {
              const estActif = filtreType === option.cle
              return (
                <button
                  key={option.cle}
                  type="button"
                  aria-pressed={estActif}
                  onClick={() => setFiltreType(option.cle)}
                  className={cn(
                    'rounded-lg border-0 px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    estActif
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option.libelle}
                </button>
              )
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <EyeOff className="size-3.5" aria-hidden="true" />
            {t('tickets.notesInternesInfo')}
          </span>
        </div>
      )}

      {/* Fil des commentaires */}
      {commentairesFiltres.length === 0 ? (
        <EtatVide
          icone={MessageSquare}
          titre={t('tickets.commentairesVideTitre')}
          message={
            estVerrouille ? t('tickets.commentairesVideVerrouille') : t('tickets.commentairesVideActif')
          }
        />
      ) : (
        <div className="space-y-3">
          {commentairesFiltres.map((commentaire, index) => (
            <article
              key={commentaire.id}
              style={{ '--delai': `${Math.min(index, 6) * 35}ms` }}
              className={cn(
                'anim-apparition rounded-lg border p-4',
                commentaire.estInterne
                  ? 'border-amber-500/35 bg-amber-500/[0.06]'
                  : 'border-border bg-muted/20',
              )}
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar className="size-7">
                    <AvatarFallback className="text-[11px] font-semibold">
                      {calculerInitiales(commentaire.auteurNom)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="leading-tight">
                    <span className="me-2 text-xs font-semibold text-foreground">
                      {commentaire.auteurNom}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {commentaire.auteurRole
                        ? obtenirLibelleRole(commentaire.auteurRole, langue)
                        : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {commentaire.estInterne ? (
                    <Badge variant="warning" className="gap-1">
                      <Lock className="size-3" aria-hidden="true" />
                      {t('tickets.badgeNoteInterne')}
                    </Badge>
                  ) : (
                    <Badge variant="secondary">{t('tickets.badgePublic')}</Badge>
                  )}
                  <time className="text-[11px] text-muted-foreground tabular-nums">
                    {formaterDateHeure(commentaire.date, langue)}
                  </time>
                </div>
              </div>

              <p className="m-0 whitespace-pre-line text-sm text-foreground/90 leading-relaxed">
                {commentaire.contenu}
              </p>
            </article>
          ))}
        </div>
      )}

      <Separator />

      {/* Formulaire d'ajout (verrouillé si le ticket est clôturé ou archivé) */}
      {estVerrouille ? (
        <div
          role="note"
          className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-3 text-xs text-muted-foreground"
        >
          <Lock className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {t('tickets.commentairesVerrouilles', {
              etat: ticket.archive ? t('tickets.verrouilleArchive') : t('tickets.verrouilleCloture'),
            })}
          </span>
        </div>
      ) : (
        <form
          onSubmit={gererEnvoi}
          noValidate
          className={cn(
            'space-y-3 rounded-lg p-3 transition-colors',
            autoriseNotesInternes && estInterne && 'border border-amber-500/35 bg-amber-500/[0.06]',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="nouveau-commentaire">
              {autoriseNotesInternes && estInterne
                ? t('tickets.labelNoteInterne')
                : t('tickets.labelCommentairePublic')}
            </Label>

            {autoriseNotesInternes && (
              <div className="flex items-center gap-2">
                <Switch
                  id="bascule-note-interne"
                  checked={estInterne}
                  disabled={envoiEnCours}
                  onCheckedChange={setEstInterne}
                />
                <Label
                  htmlFor="bascule-note-interne"
                  className="cursor-pointer text-xs font-medium text-foreground"
                >
                  {t('tickets.switchNoteInterne')}
                </Label>
              </div>
            )}
          </div>

          {/* Réponses rapides pré-rédigées : réservées à l'équipe pour les commentaires publics */}
          {autoriseNotesInternes && !estInterne && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Sparkles className="size-3 text-primary" aria-hidden="true" />
                {t('tickets.reponsesRapidesLabel')}
              </span>
              {CLES_REPONSES_RAPIDES_EQUIPE.map((modele) => (
                <button
                  key={modele.cle}
                  type="button"
                  disabled={envoiEnCours}
                  onClick={() => insererReponseRapide(t(modele.cleTexte))}
                  className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground disabled:opacity-50 cursor-pointer"
                >
                  {t(modele.cleLibelle)}
                </button>
              ))}
            </div>
          )}

          <Textarea
            ref={champMessageRef}
            id="nouveau-commentaire"
            rows={3}
            placeholder={
              autoriseNotesInternes && estInterne
                ? t('tickets.placeholderNoteInterne')
                : t('tickets.placeholderCommentairePublic')
            }
            value={contenu}
            disabled={envoiEnCours}
            aria-invalid={Boolean(erreur)}
            onChange={(e) => {
              setContenu(e.target.value)
              if (erreur) setErreur('')
            }}
          />
          {erreur && <p className="m-0 text-xs font-medium text-destructive">{erreur}</p>}

          <div className="flex justify-end">
            <BoutonChargement
              type="submit"
              size="sm"
              variant={autoriseNotesInternes && estInterne ? 'secondary' : 'default'}
              className={
                autoriseNotesInternes && estInterne
                  ? 'border border-amber-500/40 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-300'
                  : undefined
              }
              chargement={envoiEnCours}
            >
              {autoriseNotesInternes && estInterne ? (
                <Lock className="size-3.5" aria-hidden="true" />
              ) : (
                <Send className="size-3.5" aria-hidden="true" />
              )}
              {envoiEnCours
                ? t('tickets.publicationEnCours')
                : autoriseNotesInternes && estInterne
                  ? t('tickets.enregistrerNoteInterne')
                  : t('tickets.publierCommentaire')}
            </BoutonChargement>
          </div>
        </form>
      )}
    </div>
  )
}

export default SectionCommentaires
