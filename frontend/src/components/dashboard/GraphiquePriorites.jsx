import { memo, useMemo } from 'react'
import { BarChart3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { useLangue } from '@/hooks/useLangue'
import { DELAIS_SLA_EN_HEURES, PRIORITES, obtenirLibellePriorite } from '@/utils/constantes'
import InfobulleGraphique from './InfobulleGraphique'

// Couleurs sémantiques alignées sur la palette --chart-1..5 d'EventDesk.
const COULEURS_PRIORITES = {
  [PRIORITES.CRITIQUE]: 'var(--chart-5)',
  [PRIORITES.HAUTE]: 'var(--chart-4)',
  [PRIORITES.MOYENNE]: 'var(--chart-3)',
  [PRIORITES.BASSE]: 'var(--chart-2)',
}

/**
 * Diagramme en barres affichant le nombre de tickets par priorité (Critique, Haute, Moyenne, Basse).
 * Cliquer sur une barre redirige vers `/tickets` pré-filtré sur cette priorité.
 */
function GraphiquePriorites({
  parPriorite = [],
  titre,
  evenementId = 'TOUS',
  delai = '160ms',
}) {
  const { langue, t } = useLangue()
  const naviguer = useNavigate()
  const titreAffiche = titre || t('dashboard.prioritesTitre')

  const { donnees, total } = useMemo(() => {
    const liste = parPriorite.map((ligne) => {
      const nomPriorite = obtenirLibellePriorite(ligne.priorite, langue)
      return {
        priorite: ligne.priorite,
        libelle: `${nomPriorite} (${DELAIS_SLA_EN_HEURES[ligne.priorite]} ${t('commun.heureUnite')})`,
        libelleCourt: nomPriorite,
        total: ligne.total,
        couleur: COULEURS_PRIORITES[ligne.priorite],
      }
    })

    const somme = liste.reduce((acc, ligne) => acc + ligne.total, 0)
    return { donnees: liste, total: somme }
  }, [parPriorite, langue, t])

  function ouvrirTicketsPriorite(priorite) {
    if (!priorite) return
    const params = new URLSearchParams({ priorite })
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
        <div className="flex flex-col items-end text-end">
          <span className="text-xs text-muted-foreground">{t('dashboard.prioritesDelais')}</span>
          {total > 0 && (
            <span className="hidden text-[10px] text-muted-foreground/80 sm:inline">
              {t('dashboard.drillDownAide')}
            </span>
          )}
        </div>
      }
    >
      {total === 0 ? (
        <EtatVide
          icone={BarChart3}
          titre={t('commun.aucuneDonnee')}
          message={t('dashboard.statutsVideMsg')}
        />
      ) : (
        <div dir="ltr" className="h-[245px] w-full min-w-0 sm:h-[270px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={donnees} margin={{ top: 10, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="libelleCourt"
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
                  <InfobulleGraphique suffixe={t('dashboard.suffixeTickets')} total={total} />
                }
                labelFormatter={(_, elements) => elements?.[0]?.payload?.libelle ?? ''}
              />
              <Bar
                dataKey="total"
                name={t('dashboard.prioritesSerie')}
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                className="cursor-pointer"
                onClick={(barre) =>
                  ouvrirTicketsPriorite(barre?.priorite ?? barre?.payload?.priorite)
                }
              >
                {donnees.map((ligne) => (
                  <Cell
                    key={ligne.priorite}
                    fill={ligne.couleur}
                    className="cursor-pointer transition-opacity hover:opacity-85"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Carte>
  )
}

export default memo(GraphiquePriorites)
