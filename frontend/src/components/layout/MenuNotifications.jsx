import { useState } from 'react'
import { AlertTriangle, ArrowUpRight, Bell, BellOff, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { useLangue } from '@/hooks/useLangue'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/lib/utils'
import { formaterDateHeure } from '@/utils/formatDate'

/**
 * Cloche de notifications de l'en-tête construite avec shadcn/ui Popover.
 */
function MenuNotifications() {
  const [ouvert, setOuvert] = useState(false)
  const { langue, t } = useLangue()
  const { notifications, nombreNonLues, marquerCommeLue, marquerToutesCommeLues } =
    useNotifications()

  const apercu = notifications.slice(0, 4)

  return (
    <Popover open={ouvert} onOpenChange={setOuvert}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('notifications.clocheAria', { count: nombreNonLues })}
          className="relative size-9 shrink-0 text-muted-foreground hover:text-foreground sm:size-8"
        >
          <Bell className="size-4" aria-hidden="true" />
          {nombreNonLues > 0 && (
            <span className="anim-pulsation-douce pointer-events-none absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground shadow-xs">
              {nombreNonLues > 9 ? '9+' : nombreNonLues}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">
              {t('navigation.notifications')}
            </span>
            {nombreNonLues > 0 && (
              <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                {nombreNonLues}
              </Badge>
            )}
          </div>

          {nombreNonLues > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={marquerToutesCommeLues}
              className="h-7 px-2 text-xs text-primary hover:text-primary"
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              {t('notifications.toutLire')}
            </Button>
          )}
        </div>

        <Separator />

        {apercu.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-8 text-center text-sm text-muted-foreground">
            <BellOff className="size-6 opacity-60" aria-hidden="true" />
            <p className="m-0">{t('notifications.videCloche')}</p>
          </div>
        ) : (
          <div className="max-h-80 divide-y divide-border overflow-y-auto">
            {apercu.map((notif) => {
              const estAlerteSla = notif.type === 'ALERTE_SLA'

              return (
                <Link
                  key={notif.id}
                  to={notif.lien || '/notifications'}
                  onClick={() => {
                    if (!notif.lue) marquerCommeLue(notif.id)
                    setOuvert(false)
                  }}
                  className={cn(
                    'flex items-start gap-3 px-4 py-3 no-underline transition-colors hover:bg-accent/60',
                    !notif.lue && 'bg-primary/[0.04] dark:bg-primary/[0.08]',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                      estAlerteSla
                        ? 'bg-destructive/12 text-destructive'
                        : 'bg-primary/12 text-primary',
                    )}
                  >
                    {estAlerteSla ? (
                      <AlertTriangle className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Bell className="size-3.5" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {notif.titre}
                      </span>
                      {!notif.lue && (
                        <span
                          aria-label={t('notifications.nonLueBadge')}
                          className="size-1.5 shrink-0 rounded-full bg-primary"
                        />
                      )}
                    </div>
                    <p className="m-0 mt-0.5 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
                      {notif.message}
                    </p>
                    <span className="mt-1 block text-[11px] text-muted-foreground/80">
                      {formaterDateHeure(notif.dateEnvoi, langue)}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        <Separator />

        <div className="p-1.5">
          <Link
            to="/notifications"
            onClick={() => setOuvert(false)}
            className="flex w-full items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-medium text-primary no-underline transition-colors hover:bg-accent"
          >
            {t('notifications.voirToutes')}
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default MenuNotifications
