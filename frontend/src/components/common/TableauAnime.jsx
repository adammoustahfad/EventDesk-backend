import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

/**
 * Tableau de données responsive et aéré avec transitions de pagination fluides.
 */
function TableauAnime({
  colonnes,
  lignes,
  cleLigne,
  rendreLigne,
  clePage = 1,
  direction = 'suivant',
}) {
  const classeTransition =
    direction === 'precedent' ? 'anim-page-precedente' : 'anim-page-suivante'

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow className="hover:bg-transparent">
            {colonnes.map((colonne) => (
              <TableHead
                key={colonne.cle}
                scope="col"
                className={cn(
                  'text-[11px] font-semibold tracking-wider text-muted-foreground uppercase',
                  colonne.className,
                )}
              >
                {colonne.libelle}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody key={clePage} className={classeTransition}>
          {lignes.map((ligne, index) => (
            <TableRow
              key={cleLigne(ligne)}
              className="anim-ligne-tableau"
              style={{ '--delai': `${Math.min(index, 5) * 20}ms` }}
            >
              {rendreLigne(ligne)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default TableauAnime
