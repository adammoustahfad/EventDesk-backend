import { useLangue } from '@/hooks/useLangue'

/**
 * Infobulle SaaS enrichie partagée par tous les graphiques Recharts :
 * affiche la valeur exacte, le pourcentage sur le total lorsque pertinent,
 * et un formatage `tabular-nums` contrasté en mode clair comme en mode sombre.
 * Force `dir={direction}` pour conserver la lecture RTL même dans un canvas SVG LTR.
 */
function InfobulleGraphique({
  active,
  payload,
  label,
  suffixe = '',
  total = null,
  afficherPartLigne = false,
}) {
  const { direction } = useLangue()
  if (!active || !payload || payload.length === 0) return null

  const totalLigne = afficherPartLigne
    ? payload.reduce((somme, entree) => somme + (Number(entree.value) || 0), 0)
    : null
  const denominateur =
    typeof total === 'number' && total > 0
      ? total
      : typeof totalLigne === 'number' && totalLigne > 0
        ? totalLigne
        : null

  return (
    <div
      dir={direction}
      className="min-w-48 rounded-xl border border-border/80 bg-popover px-3.5 py-2.5 text-start text-xs text-popover-foreground shadow-[var(--shadow-popover)]"
    >
      {label && (
        <div className="mb-1.5 border-b border-border/60 pb-1 font-semibold text-foreground">
          {label}
        </div>
      )}
      <div className="space-y-1.5">
        {payload.map((entree) => {
          const valeurNum = Number(entree.value) || 0
          const partPourcent = denominateur ? Math.round((valeurNum / denominateur) * 100) : null

          return (
            <div
              key={`${entree.dataKey ?? entree.name}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: entree.color || entree.payload?.couleur || 'var(--chart-1)',
                  }}
                />
                {entree.name}
              </span>
              <span className="inline-flex items-baseline gap-1.5 tabular-nums">
                <strong className="font-bold text-foreground">
                  {entree.value}
                  {suffixe}
                </strong>
                {partPourcent !== null && (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    ({partPourcent} %)
                  </span>
                )}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default InfobulleGraphique
