import { memo, useMemo } from 'react'
import { Timer } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { Badge } from '@/components/ui/badge'
import { useLangue } from '@/hooks/useLangue'
import { DELAIS_SLA_EN_HEURES, obtenirLibellePriorite } from '@/utils/constantes'
import InfobulleGraphique from './InfobulleGraphique'

/**
 * Graphique de respect des SLA par niveau de priorité (2 h, 8 h, 24 h, 72 h)
 * avec jauge de conformité globale et drill-down vers les tickets filtrés.
 */
function GraphiqueSla({
  slaParPriorite = [],
  tauxGlobal = 0,
  titre,
  evenementId = 'TOUS',
  delai = '200ms',
}) {
  const { langue, t } = useLangue()
  const naviguer = useNavigate()
  const titreAffiche = titre || t('dashboard.slaTitre')

  const donnees = useMemo(
    () =>
      slaParPriorite.map((ligne) => ({
        priorite: ligne.priorite,
        libelle: `${obtenirLibellePriorite(ligne.priorite, langue)} (${DELAIS_SLA_EN_HEURES[ligne.priorite]} ${t('commun.heureUnite')})`,
        respectes: ligne.respectes,
        horsDelai: ligne.horsDelai,
      })),
    [slaParPriorite, langue, t],
  )

  function ouvrirTicketsSla(priorite, uniquementRetard = false) {
    if (!priorite) return
    const params = new URLSearchParams({ priorite })
    if (uniquementRetard) params.set('retard', '1')
    if (evenementId && evenementId !== 'TOUS') {
      params.set('evenement', String(evenementId))
    }
    naviguer(`/tickets?${params.toString()}`)
  }

  return (
    <Carte
      titre={titreAffiche}
      delai={delai}
      className="h-full"
      actions={
        <Badge variant={tauxGlobal >= 90 ? 'success' : 'warning'} dot className="tabular-nums">
          {t('dashboard.slaBadgeRespectes', { taux: tauxGlobal })}
        </Badge>
      }
    >
      {donnees.length === 0 ? (
        <EtatVide
          icone={Timer}
          titre={t('dashboard.slaVideTitre')}
          message={t('dashboard.slaVideMsg')}
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t('dashboard.slaTauxGlobal')}</span>
              <strong className="font-bold text-foreground tabular-nums">{tauxGlobal} %</strong>
            </div>
            <div
              role="progressbar"
              aria-valuenow={tauxGlobal}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${tauxGlobal}%` }}
              />
            </div>
          </div>

          <div dir="ltr" className="h-[215px] w-full min-w-0 sm:h-[225px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={donnees} margin={{ top: 6, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="libelle"
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(valeur) => `${valeur}%`}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<InfobulleGraphique suffixe=" %" />} />
                <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: '0.8rem' }} />
                <Bar
                  dataKey="respectes"
                  name={t('dashboard.slaDansDelais')}
                  stackId="sla"
                  fill="var(--chart-2)"
                  maxBarSize={40}
                  className="cursor-pointer"
                  onClick={(barre) =>
                    ouvrirTicketsSla(barre?.priorite ?? barre?.payload?.priorite, false)
                  }
                />
                <Bar
                  dataKey="horsDelai"
                  name={t('dashboard.slaHorsDelai')}
                  stackId="sla"
                  fill="var(--chart-5)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                  className="cursor-pointer"
                  onClick={(barre) =>
                    ouvrirTicketsSla(barre?.priorite ?? barre?.payload?.priorite, true)
                  }
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </Carte>
  )
}

export default memo(GraphiqueSla)
