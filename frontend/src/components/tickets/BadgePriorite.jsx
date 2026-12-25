import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { PRIORITES, obtenirLibellePriorite } from '@/utils/constantes'

const CONFIG_PRIORITES = {
  [PRIORITES.CRITIQUE]: { variante: 'destructive', pulse: true },
  [PRIORITES.HAUTE]: { variante: 'warning', pulse: false },
  [PRIORITES.MOYENNE]: { variante: 'info', pulse: false },
  [PRIORITES.BASSE]: { variante: 'success', pulse: false },
}

/**
 * Pastille "pill" fine avec point coloré (ex. ● Critique, ● Haute) indiquant
 * la priorité d'un ticket.
 */
function BadgePriorite({ priorite }) {
  const { langue } = useLangue()
  const config = CONFIG_PRIORITES[priorite] ?? CONFIG_PRIORITES[PRIORITES.MOYENNE]

  return (
    <Badge variant={config.variante} dot pulse={config.pulse}>
      {obtenirLibellePriorite(priorite, langue)}
    </Badge>
  )
}

export default BadgePriorite
