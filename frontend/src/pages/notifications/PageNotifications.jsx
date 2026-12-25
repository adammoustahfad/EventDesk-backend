import { useCallback, useMemo, useRef, useState } from 'react'
import { Activity, BellOff, CheckCheck, Radio, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EnTetePage from '@/components/common/EnTetePage'
import EtatVide from '@/components/common/EtatVide'
import Pagination from '@/components/common/Pagination'
import SqueletteListe from '@/components/common/SqueletteListe'
import NotificationItem from '@/components/notifications/NotificationItem'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useLangue } from '@/hooks/useLangue'
import { useNotifications } from '@/hooks/useNotifications'
import { usePaginationUrl } from '@/hooks/usePaginationUrl'
import { cn } from '@/lib/utils'
import { MODE_DEMONSTRATION } from '@/utils/configuration'

const ELEMENTS_PAR_PAGE = 5

const BADGES_MERCURE = {
  connecte: { cle: 'notifications.mercure.connecte', variante: 'success' },
  simulation: { cle: 'notifications.mercure.simulation', variante: 'default' },
  deconnecte: { cle: 'notifications.mercure.deconnecte', variante: 'warning' },
  inactif: { cle: 'notifications.mercure.inactif', variante: 'secondary' },
}

/**
 * Centre de notifications complet (/notifications) :
 * affiche les alertes SLA, affectations, transitions et commentaires avec
 * squelettes de chargement, filtres responsives et retours visuels toasts.
 */
function PageNotifications() {
  const { t } = useLangue()
  const {
    notifications,
    nombreNonLues,
    chargement,
    statutMercure,
    marquerCommeLue,
    marquerToutesCommeLues,
    simulerReceptionTempsReel,
  } = useNotifications()

  const [filtreLecture, setFiltreLecture] = useState('TOUTES')
  const [filtreType, setFiltreType] = useState('TOUS')
  const refListeNotifications = useRef(null)

  const notificationsFiltrees = useMemo(() => {
    return notifications.filter((notif) => {
      if (filtreLecture === 'NON_LUES' && notif.lue) return false
      if (filtreLecture === 'LUES' && !notif.lue) return false
      if (filtreType !== 'TOUS' && notif.type !== filtreType) return false
      return true
    })
  }, [notifications, filtreLecture, filtreType])

  const pagination = usePaginationUrl({
    totalElements: notificationsFiltrees.length,
    parPageDefaut: ELEMENTS_PAR_PAGE,
    refConteneur: refListeNotifications,
  })
  const { reinitialiserPage } = pagination

  const notificationsPage = notificationsFiltrees.slice(pagination.debutIndex, pagination.finIndex)

  const filtresActifs = filtreLecture !== 'TOUTES' || filtreType !== 'TOUS'

  const reinitialiserFiltres = useCallback(() => {
    setFiltreLecture('TOUTES')
    setFiltreType('TOUS')
    reinitialiserPage()
  }, [reinitialiserPage])

  const marquerLueAvecRetour = useCallback(
    (id) => marquerCommeLue(id, { afficherToast: true }),
    [marquerCommeLue],
  )

  const infoMercure = BADGES_MERCURE[statutMercure] ?? BADGES_MERCURE.inactif

  return (
    <div className="space-y-6">
      <EnTetePage titre={t('notifications.titre')} description={t('notifications.description')}>
        {MODE_DEMONSTRATION && (
          <Button type="button" variant="outline" onClick={simulerReceptionTempsReel}>
            <Radio className="size-4" aria-hidden="true" />
            {t('notifications.simulerTempsReel')}
          </Button>
        )}

        <Button type="button" disabled={nombreNonLues === 0} onClick={marquerToutesCommeLues}>
          <CheckCheck className="size-4" aria-hidden="true" />
          {t('notifications.toutMarquerLu', { count: nombreNonLues })}
        </Button>
      </EnTetePage>

      {/* Barre de filtres compacte et statut de la connexion Mercure */}
      <div className="surface-carte flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label={t('notifications.filtreLectureLabel')}
            className="inline-flex w-full flex-wrap items-center rounded-xl border border-border bg-muted/40 p-1 sm:w-auto"
          >
            {[
              { cle: 'TOUTES', libelle: t('notifications.toutes', { count: notifications.length }) },
              { cle: 'NON_LUES', libelle: t('notifications.nonLues', { count: nombreNonLues }) },
              {
                cle: 'LUES',
                libelle: t('notifications.lues', { count: notifications.length - nombreNonLues }),
              },
            ].map((option) => {
              const estActif = filtreLecture === option.cle
              return (
                <button
                  key={option.cle}
                  type="button"
                  aria-pressed={estActif}
                  onClick={() => {
                    setFiltreLecture(option.cle)
                    reinitialiserPage()
                  }}
                  className={cn(
                    'flex-1 rounded-lg border-0 px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial sm:py-1',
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

          <Select
            value={filtreType}
            onValueChange={(val) => {
              setFiltreType(val)
              reinitialiserPage()
            }}
          >
            <SelectTrigger
              aria-label={t('notifications.filtreTypeLabel')}
              className="h-9.5 w-full text-xs sm:h-9 sm:w-[195px]"
            >
              <SelectValue placeholder={t('notifications.tousTypes')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TOUS">{t('notifications.tousTypes')}</SelectItem>
              <SelectItem value="ALERTE_SLA">{t('notifications.typesPluriel.ALERTE_SLA')}</SelectItem>
              <SelectItem value="TICKET_AFFECTE">
                {t('notifications.typesPluriel.TICKET_AFFECTE')}
              </SelectItem>
              <SelectItem value="STATUT_CHANGE">
                {t('notifications.typesPluriel.STATUT_CHANGE')}
              </SelectItem>
              <SelectItem value="TICKET_CREE">
                {t('notifications.typesPluriel.TICKET_CREE')}
              </SelectItem>
              <SelectItem value="COMMENTAIRE">
                {t('notifications.typesPluriel.COMMENTAIRE')}
              </SelectItem>
            </SelectContent>
          </Select>

          {filtresActifs && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title={t('commun.reinitialiserFiltres')}
              aria-label={t('commun.reinitialiserFiltres')}
              onClick={reinitialiserFiltres}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        <Badge variant={infoMercure.variante} dot className="gap-1.5">
          <Activity className="size-3" aria-hidden="true" />
          {t(infoMercure.cle)}
        </Badge>
      </div>

      {/* Liste paginée avec état de chargement squelette harmonisé et état vide actionnable */}
      <div ref={refListeNotifications} className="scroll-mt-24">
        {chargement && notifications.length === 0 ? (
          <SqueletteListe
            variante="notifications"
            nombre={Math.min(pagination.parPage, 5)}
          />
        ) : notificationsFiltrees.length === 0 ? (
          <Carte>
            <EtatVide
              icone={BellOff}
              titre={t('notifications.videTitre')}
              message={
                filtresActifs ? t('notifications.videMsgFiltres') : t('notifications.videMsgAJour')
              }
              action={
                filtresActifs ? (
                  <Button type="button" variant="outline" onClick={reinitialiserFiltres}>
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    {t('commun.reinitialiserFiltres')}
                  </Button>
                ) : MODE_DEMONSTRATION ? (
                  <Button type="button" variant="outline" onClick={simulerReceptionTempsReel}>
                    <Radio className="size-3.5" aria-hidden="true" />
                    {t('notifications.simulerBtn')}
                  </Button>
                ) : (
                  <Button asChild variant="outline">
                    <Link to="/tickets" className="no-underline">
                      {t('notifications.consulterTickets')}
                    </Link>
                  </Button>
                )
              }
            />
          </Carte>
        ) : (
          <div>
            <div
              key={`${pagination.pageValide}-${pagination.parPage}`}
              className={cn(
                'space-y-3',
                pagination.directionPage === 'precedent'
                  ? 'anim-page-precedente'
                  : 'anim-page-suivante',
              )}
            >
              {notificationsPage.map((notif, index) => (
                <NotificationItem
                  key={notif.id}
                  notification={notif}
                  onMarquerLue={marquerLueAvecRetour}
                  delai={`${index * 45}ms`}
                />
              ))}
            </div>

            <Pagination
              pageCourante={pagination.pageValide}
              nombreTotalPages={pagination.nombreTotalPages}
              totalElements={notificationsFiltrees.length}
              parPage={pagination.parPage}
              taillesPage={pagination.taillesDisponibles}
              onChangerPage={pagination.changerPage}
              onChangerParPage={pagination.changerParPage}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default PageNotifications
