import { memo } from 'react'
import {
  AlertTriangle,
  Check,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  UserCheck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import { formaterDateHeure } from '@/utils/formatDate'

const CONFIG_TYPES = {
  ALERTE_SLA: {
    cle: 'notifications.types.ALERTE_SLA',
    icone: AlertTriangle,
    styleIcone: 'bg-destructive/12 text-destructive',
    varianteBadge: 'destructive',
  },
  TICKET_AFFECTE: {
    cle: 'notifications.types.TICKET_AFFECTE',
    icone: UserCheck,
    styleIcone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    varianteBadge: 'warning',
  },
  STATUT_CHANGE: {
    cle: 'notifications.types.STATUT_CHANGE',
    icone: RefreshCw,
    styleIcone: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
    varianteBadge: 'info',
  },
  TICKET_CREE: {
    cle: 'notifications.types.TICKET_CREE',
    icone: PlusCircle,
    styleIcone: 'bg-primary/12 text-primary',
    varianteBadge: 'default',
  },
  COMMENTAIRE: {
    cle: 'notifications.types.COMMENTAIRE',
    icone: MessageSquare,
    styleIcone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    varianteBadge: 'success',
  },
}

/**
 * Carte shadcn/ui d'une notification dans le centre de notifications (/notifications).
 */
function NotificationItem({ notification, onMarquerLue, delai = '0ms' }) {
  const { langue, t } = useLangue()
  const config = CONFIG_TYPES[notification.type] ?? CONFIG_TYPES.STATUT_CHANGE
  const Icone = config.icone

  return (
    <Card
      style={{ '--delai': delai }}
      className={cn(
        'anim-apparition py-0 transition-all duration-150 hover:shadow-[var(--shadow-card-hover)]',
        !notification.lue &&
          'ring-1 ring-inset ring-primary/25 bg-primary/[0.03] dark:bg-primary/[0.07]',
      )}
    >
      <CardContent className="flex items-start gap-3.5 p-4">
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
            config.styleIcone,
          )}
        >
          <Icone className="size-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{notification.titre}</span>
              <Badge variant={config.varianteBadge}>{t(config.cle)}</Badge>
              {!notification.lue && (
                <Badge variant="outline" className="border-primary/40 text-primary">
                  {t('notifications.nonLueBadge')}
                </Badge>
              )}
            </div>
            <time className="text-xs text-muted-foreground tabular-nums">
              {formaterDateHeure(notification.dateEnvoi, langue)}
            </time>
          </div>

          <p className="m-0 mb-3 text-xs text-muted-foreground leading-relaxed">
            {notification.message}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {notification.lien && (
              <Button asChild variant="outline" size="sm">
                <Link
                  to={notification.lien}
                  className="no-underline"
                  onClick={() => {
                    if (!notification.lue) onMarquerLue(notification.id)
                  }}
                >
                  {t('notifications.ouvrirTicket')}
                </Link>
              </Button>
            )}
            {!notification.lue && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onMarquerLue(notification.id)}
              >
                <Check className="size-3.5" aria-hidden="true" />
                {t('notifications.marquerCommeLue')}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default memo(NotificationItem)
