import { memo, useState } from 'react'
import { Users } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { useLangue } from '@/hooks/useLangue'
import { cn } from '@/lib/utils'
import InfobulleGraphique from './InfobulleGraphique'

/**
 * Graphique en barres horizontales empilées présentant la charge actuelle
 * de chaque technicien (tickets affectés, en cours et en retard SLA)
 * avec légendes interactives permettant de filtrer les séries au clic.
 */
function GraphiqueChargeTechniciens({ chargeTechniciens = [], titre, delai = '220ms' }) {
  const { t } = useLangue()
  const [seriesMasquees, setSeriesMasquees] = useState({
    affectes: false,
    enCours: false,
    enRetard: false,
  })

  const titreAffiche = titre || t('dashboard.chargeTitre')

  const series = [
    { cle: 'affectes', nom: t('dashboard.chargeAffectes'), couleur: 'var(--chart-4)' },
    { cle: 'enCours', nom: t('dashboard.chargeEnCours'), couleur: 'var(--chart-3)' },
    { cle: 'enRetard', nom: t('dashboard.chargeEnRetard'), couleur: 'var(--chart-5)' },
  ]

  function basculerSerie(cle) {
    setSeriesMasquees((actuel) => ({ ...actuel, [cle]: !actuel[cle] }))
  }

  const toutesMasquees =
    seriesMasquees.affectes && seriesMasquees.enCours && seriesMasquees.enRetard

  return (
    <Carte
      titre={titreAffiche}
      delai={delai}
      actions={
        <span className="text-xs text-muted-foreground">{t('dashboard.chargeSousTitre')}</span>
      }
    >
      {chargeTechniciens.length === 0 ? (
        <EtatVide
          icone={Users}
          titre={t('dashboard.chargeVideTitre')}
          message={t('dashboard.chargeVideMsg')}
        />
      ) : (
        <div className="space-y-3">
          {toutesMasquees ? (
            <div className="flex h-[225px] items-center justify-center rounded-xl border border-dashed border-border/80 px-4 text-center text-xs text-muted-foreground sm:h-[240px]">
              {t('dashboard.aucuneSerieVisible')}
            </div>
          ) : (
            <div dir="ltr" className="h-[225px] w-full min-w-0 sm:h-[240px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart
                  data={chargeTechniciens}
                  layout="vertical"
                  margin={{ top: 6, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="nom"
                    width={106}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={
                      <InfobulleGraphique
                        suffixe={t('dashboard.suffixeTickets')}
                        afficherPartLigne
                      />
                    }
                  />
                  <Bar
                    dataKey="affectes"
                    name={t('dashboard.chargeAffectes')}
                    hide={seriesMasquees.affectes}
                    stackId="charge"
                    fill="var(--chart-4)"
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="enCours"
                    name={t('dashboard.chargeEnCours')}
                    hide={seriesMasquees.enCours}
                    stackId="charge"
                    fill="var(--chart-3)"
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="enRetard"
                    name={t('dashboard.chargeEnRetard')}
                    hide={seriesMasquees.enRetard}
                    stackId="charge"
                    fill="var(--chart-5)"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Légende interactive cliquable */}
          <div
            className="flex flex-wrap items-center justify-center gap-2"
            title={t('dashboard.legendeInteractifAide')}
          >
            {series.map((serie) => {
              const masquee = Boolean(seriesMasquees[serie.cle])
              return (
                <button
                  key={serie.cle}
                  type="button"
                  aria-pressed={!masquee}
                  onClick={() => basculerSerie(serie.cle)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    masquee
                      ? 'border-border/60 bg-muted/30 text-muted-foreground/60 line-through'
                      : 'border-border bg-card text-foreground shadow-2xs hover:border-primary/40',
                  )}
                >
                  <span
                    className="size-2.5 rounded-full transition-opacity"
                    style={{
                      backgroundColor: serie.couleur,
                      opacity: masquee ? 0.35 : 1,
                    }}
                    aria-hidden="true"
                  />
                  {serie.nom}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </Carte>
  )
}

export default memo(GraphiqueChargeTechniciens)
