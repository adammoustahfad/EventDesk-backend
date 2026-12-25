import { ArrowRight, History, User } from 'lucide-react'
import EtatVide from '@/components/common/EtatVide'
import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { obtenirLibelleRole } from '@/utils/constantes'
import { formaterDateHeure } from '@/utils/formatDate'
import { estEntreeHistoriqueInterne, peutVoirNotesInternes } from '@/utils/permissions'

/**
 * Frise chronologique présentant l'historique complet des interventions
 * et modifications d'un ticket (auteur, date, action et valeurs avant / après).
 * Défense en profondeur : masque toute entrée de note interne pour le rôle Client.
 */
function HistoriqueTicket({ historique = [], utilisateur = null }) {
  const { langue, t } = useLangue()

  const autoriseNotesInternes = utilisateur ? peutVoirNotesInternes(utilisateur) : true
  const entreesVisibles = autoriseNotesInternes
    ? historique
    : historique.filter((entree) => !estEntreeHistoriqueInterne(entree))

  if (entreesVisibles.length === 0) {
    return (
      <EtatVide
        icone={History}
        titre={t('tickets.historiqueVideTitre')}
        message={t('tickets.historiqueVideMsg')}
      />
    )
  }

  return (
    <ol
      aria-label={t('tickets.historiqueAria')}
      className="relative m-0 list-none space-y-4 border-s border-border ps-6"
    >
      {entreesVisibles.map((entree, index) => (
        <li
          key={entree.id}
          style={{ '--delai': `${Math.min(index, 8) * 35}ms` }}
          className="anim-apparition relative rounded-lg border border-border bg-muted/20 p-3.5"
        >
          <span
            aria-hidden="true"
            className="absolute top-4 -start-[1.85rem] size-3 rounded-full border-2 border-background bg-primary ring-2 ring-primary/20"
          />

          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">{entree.action}</span>
            <time className="text-[11px] text-muted-foreground">
              {formaterDateHeure(entree.date, langue)}
            </time>
          </div>

          {entree.details && (
            <p className="m-0 mb-2 text-xs text-muted-foreground leading-relaxed">
              {entree.details}
            </p>
          )}

          {(entree.ancienneValeur || entree.nouvelleValeur) && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {entree.ancienneValeur && <Badge variant="secondary">{entree.ancienneValeur}</Badge>}
              {entree.ancienneValeur && entree.nouvelleValeur && (
                <ArrowRight
                  className="size-3.5 text-muted-foreground rtl:rotate-180"
                  aria-hidden="true"
                />
              )}
              {entree.nouvelleValeur && <Badge variant="default">{entree.nouvelleValeur}</Badge>}
            </div>
          )}

          <div className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <User className="size-3" aria-hidden="true" />
            <span>
              {entree.auteurNom}
              {entree.auteurRole ? ` · ${obtenirLibelleRole(entree.auteurRole, langue)}` : ''}
            </span>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default HistoriqueTicket
