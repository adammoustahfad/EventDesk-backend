import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { determinerStatutEvenement } from '@/utils/formatDate'

const CONFIG_STATUTS = {
  EN_COURS: { cle: 'evenements.statuts.EN_COURS', variante: 'success', pulse: true },
  A_VENIR: { cle: 'evenements.statuts.A_VENIR', variante: 'info', pulse: false },
  TERMINE: { cle: 'evenements.statuts.TERMINE', variante: 'secondary', pulse: false },
  ARCHIVE: { cle: 'evenements.statuts.ARCHIVE', variante: 'warning', pulse: false },
}

/**
 * Pastille "pill" fine avec point coloré indiquant l'état d'un événement :
 * ● En cours, ● À venir, ● Terminé ou ● Archivé.
 */
function BadgeStatutEvenement({ evenement }) {
  const { t } = useLangue()
  const statut = determinerStatutEvenement(evenement)
  const config = CONFIG_STATUTS[statut] ?? CONFIG_STATUTS.A_VENIR

  return (
    <Badge variant={config.variante} dot pulse={config.pulse}>
      {t(config.cle)}
    </Badge>
  )
}

export default BadgeStatutEvenement
