import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'

const CONFIG_STATUTS = {
  [STATUTS_TICKET.NOUVEAU]: { variante: 'default', pulse: false },
  [STATUTS_TICKET.OUVERT]: { variante: 'info', pulse: false },
  [STATUTS_TICKET.AFFECTE]: { variante: 'warning', pulse: false },
  [STATUTS_TICKET.EN_COURS]: { variante: 'default', pulse: true },
  [STATUTS_TICKET.RESOLU]: { variante: 'success', pulse: false },
  [STATUTS_TICKET.CLOTURE]: { variante: 'secondary', pulse: false },
}

/**
 * Pastille "pill" fine avec point coloré (ex. ● En cours, ● Résolu) indiquant
 * le statut d'un ticket dans le workflow EventDesk.
 */
function BadgeStatutTicket({ statut }) {
  const { langue } = useLangue()
  const config = CONFIG_STATUTS[statut] ?? { variante: 'secondary', pulse: false }

  return (
    <Badge variant={config.variante} dot pulse={config.pulse}>
      {obtenirLibelleStatut(statut, langue)}
    </Badge>
  )
}

export default BadgeStatutTicket
