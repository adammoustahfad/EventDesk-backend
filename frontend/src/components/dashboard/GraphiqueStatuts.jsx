import { memo, useMemo } from 'react'
import { PieChart as IconePieChart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { useLangue } from '@/hooks/useLangue'
import { ORDRE_WORKFLOW, STATUTS_TICKET, obtenirLibelleStatut } from '@/utils/constantes'
import InfobulleGraphique from './InfobulleGraphique'

// Couleurs centralisées sur les tokens --chart-1..5 pour rester cohérentes en clair/sombre.
const COULEURS_STATUTS = {
  [STATUTS_TICKET.NOUVEAU]: 'var(--chart-1)',
  [STATUTS_TICKET.OUVERT]: 'var(--chart-3)',
  [STATUTS_TICKET.AFFECTE]: 'var(--chart-4)',
  [STATUTS_TICKET.EN_COURS]: '#6366f1',
  [STATUTS_TICKET.RESOLU]: 'var(--chart-2)',
  [STATUTS_TICKET.CLOTURE]: 'var(--muted-foreground)',
}

/**
 * Diagramme circulaire (anneau) présentant la répartition des tickets par statut.
 * Cliquer sur un segment redirige directement vers `/tickets` pré-filtré sur ce statut.
 */
function GraphiqueStatuts({
  parStatut = {},
  titre,
  evenementId = 'TOUS',
  delai = '120ms',
}) {
  const { langue, t } = useLangue()
  const naviguer = useNavigate()
  const titreAffiche = titre || t('dashboard.statutsTitre')

  const { donnees, total } = useMemo(() => {
    const liste = ORDRE_WORKFLOW.map((statut) => ({
      statut,
      name: obtenirLibelleStatut(statut, langue),
      value: parStatut[statut] ?? 0,
      couleur: COULEURS_STATUTS[statut],
    })).filter((entree) => entree.value > 0)

    const somme = liste.reduce((acc, entree) => acc + entree.value, 0)
    return { donnees: liste, total: somme }
  }, [parStatut, langue])

  function ouvrirTicketsStatut(statut) {
    if (!statut) return
    const params = new URLSearchParams({ statut })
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
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {t('dashboard.statutsTotal', { total })}
          </span>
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
          icone={IconePieChart}
          titre={t('commun.aucuneDonnee')}
          message={t('dashboard.statutsVideMsg')}
        />
      ) : (
        <div dir="ltr" className="h-[250px] w-full min-w-0 sm:h-[270px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart>
              <Pie
                data={donnees}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                innerRadius={52}
                outerRadius={82}
                paddingAngle={3}
                className="cursor-pointer outline-none"
                onClick={(segment) => ouvrirTicketsStatut(segment?.statut ?? segment?.payload?.statut)}
              >
                {donnees.map((entree) => (
                  <Cell
                    key={entree.statut}
                    fill={entree.couleur}
                    stroke="none"
                    className="cursor-pointer transition-opacity hover:opacity-85"
                  />
                ))}
              </Pie>
              <Tooltip
                content={
                  <InfobulleGraphique suffixe={t('dashboard.suffixeTickets')} total={total} />
                }
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                wrapperStyle={{ fontSize: '0.78rem', cursor: 'pointer' }}
                onClick={(entree) => {
                  const statutTrouve = entree?.payload?.statut
                  if (statutTrouve) ouvrirTicketsStatut(statutTrouve)
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </Carte>
  )
}

export default memo(GraphiqueStatuts)
