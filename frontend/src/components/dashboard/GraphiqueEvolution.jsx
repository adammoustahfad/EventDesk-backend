import { memo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import {
  Area,
  AreaChart,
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
 * Diagramme linéaire / aire présentant l'évolution des tickets créés et résolus,
 * équipé de légendes interactives permettant de filtrer/masquer chaque série au clic.
 */
function GraphiqueEvolution({ evolution = [], titre, sousTitre, delai = '80ms' }) {
  const { t } = useLangue()
  const [seriesMasquees, setSeriesMasquees] = useState({ crees: false, resolus: false })

  const titreAffiche = titre || t('dashboard.evolutionTitre')
  const sousTitreAffiche = sousTitre || t('dashboard.evolutionSousTitre')

  const series = [
    { cle: 'crees', nom: t('dashboard.evolutionCrees'), couleur: 'var(--chart-1)' },
    { cle: 'resolus', nom: t('dashboard.evolutionResolus'), couleur: 'var(--chart-2)' },
  ]

  function basculerSerie(cle) {
    setSeriesMasquees((actuel) => ({ ...actuel, [cle]: !actuel[cle] }))
  }

  const toutesMasquees = seriesMasquees.crees && seriesMasquees.resolus

  return (
    <Carte
      titre={titreAffiche}
      delai={delai}
      className="h-full"
      actions={<span className="text-xs text-muted-foreground">{sousTitreAffiche}</span>}
    >
      {evolution.length === 0 ? (
        <EtatVide
          icone={TrendingUp}
          titre={t('dashboard.evolutionVideTitre')}
          message={t('dashboard.evolutionVideMsg')}
        />
      ) : (
        <div className="space-y-3">
          {toutesMasquees ? (
            <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border/80 px-4 text-center text-xs text-muted-foreground sm:h-[245px]">
              {t('dashboard.aucuneSerieVisible')}
            </div>
          ) : (
            <div dir="ltr" className="h-[220px] w-full min-w-0 sm:h-[245px]">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={evolution} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
                  <defs>
                    <linearGradient id="degradeCrees" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.26} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="degradeResolus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.26} />
                      <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="libelle"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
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
                  <Area
                    type="monotone"
                    dataKey="crees"
                    name={t('dashboard.evolutionCrees')}
                    hide={seriesMasquees.crees}
                    stroke="var(--chart-1)"
                    strokeWidth={2.4}
                    fill="url(#degradeCrees)"
                    activeDot={{ r: 5 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolus"
                    name={t('dashboard.evolutionResolus')}
                    hide={seriesMasquees.resolus}
                    stroke="var(--chart-2)"
                    strokeWidth={2.4}
                    fill="url(#degradeResolus)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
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

export default memo(GraphiqueEvolution)
