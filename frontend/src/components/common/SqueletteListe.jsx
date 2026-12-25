import Carte from './Carte'
import Squelette from './Squelette'

/**
 * Squelettes de chargement harmonisés reproduisant la géométrie réelle des vues
 * (tableau, cartes, kanban, notifications) afin d'éviter tout saut visuel (CLS).
 *
 * Variantes disponibles :
 *  - "tableau"       : lignes structurées desktop (>= md) + cartes tactiles mobile (< md)
 *  - "cartes"        : grille responsive 1/2/3 colonnes de cartes métier
 *  - "kanban"        : colonnes horizontales de cartes tickets
 *  - "notifications" : pile de cartes notifications avec icône, méta et actions
 */
function SqueletteListe({ variante = 'tableau', nombre = 5 }) {
  const indices = Array.from({ length: nombre }, (_, i) => i)

  if (variante === 'cartes') {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3" aria-busy="true">
        {indices.map((index) => (
          <Carte key={index}>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Squelette largeur="3.25rem" hauteur="3.25rem" className="shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Squelette largeur="5rem" hauteur="1.25rem" className="rounded-full" />
                    <Squelette largeur="4rem" hauteur="0.9rem" />
                  </div>
                  <Squelette largeur="85%" hauteur="1.1rem" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Squelette largeur="100%" hauteur="0.8rem" />
                <Squelette largeur="72%" hauteur="0.8rem" />
              </div>
              <div className="space-y-2">
                <Squelette largeur="65%" hauteur="0.75rem" />
                <Squelette largeur="55%" hauteur="0.75rem" />
              </div>
              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <Squelette largeur="6.5rem" hauteur="2rem" className="rounded-lg" />
                <div className="flex gap-1.5">
                  <Squelette largeur="2rem" hauteur="2rem" className="rounded-lg" />
                  <Squelette largeur="2rem" hauteur="2rem" className="rounded-lg" />
                </div>
              </div>
            </div>
          </Carte>
        ))}
      </div>
    )
  }

  if (variante === 'kanban') {
    return (
      <div className="flex gap-4 overflow-x-auto pb-3" aria-busy="true">
        {[0, 1, 2, 3].map((col) => (
          <div
            key={col}
            className="flex w-[278px] shrink-0 flex-col gap-3 rounded-2xl border border-border/80 bg-muted/30 p-3 sm:w-[285px]"
          >
            <div className="flex items-center justify-between px-1">
              <Squelette largeur="5.5rem" hauteur="1.35rem" className="rounded-full" />
              <Squelette largeur="1.5rem" hauteur="1.25rem" className="rounded-full" />
            </div>
            {[0, 1].map((card) => (
              <div key={card} className="surface-carte space-y-2.5 rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Squelette largeur="5.5rem" hauteur="0.85rem" />
                  <Squelette largeur="4rem" hauteur="1.2rem" className="rounded-full" />
                </div>
                <Squelette largeur="90%" hauteur="0.95rem" />
                <Squelette largeur="65%" hauteur="0.75rem" />
                <Squelette largeur="100%" hauteur="0.45rem" className="rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (variante === 'notifications') {
    return (
      <div className="space-y-3" aria-busy="true">
        {indices.map((index) => (
          <Carte key={index}>
            <div className="flex items-start gap-3.5">
              <Squelette largeur="2.25rem" hauteur="2.25rem" className="shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Squelette largeur="11rem" hauteur="1rem" />
                    <Squelette largeur="4.5rem" hauteur="1.25rem" className="rounded-full" />
                  </div>
                  <Squelette largeur="6rem" hauteur="0.8rem" />
                </div>
                <Squelette largeur="88%" hauteur="0.85rem" />
                <div className="flex items-center gap-2 pt-0.5">
                  <Squelette largeur="7rem" hauteur="1.9rem" className="rounded-lg" />
                  <Squelette largeur="8rem" hauteur="1.9rem" className="rounded-lg" />
                </div>
              </div>
            </div>
          </Carte>
        ))}
      </div>
    )
  }

  // Variante "tableau" (défaut) : cartes compactes sur mobile (< md), lignes tabulaires sur desktop.
  return (
    <Carte>
      <div aria-busy="true">
        {/* Squelettes mobile (< md) */}
        <div className="space-y-2.5 md:hidden">
          {indices.map((index) => (
            <div key={index} className="space-y-2.5 rounded-xl border border-border/80 bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <Squelette largeur="6.5rem" hauteur="0.9rem" />
                <div className="flex gap-1.5">
                  <Squelette largeur="4rem" hauteur="1.25rem" className="rounded-full" />
                  <Squelette largeur="4.5rem" hauteur="1.25rem" className="rounded-full" />
                </div>
              </div>
              <Squelette largeur="85%" hauteur="1rem" />
              <Squelette largeur="60%" hauteur="0.75rem" />
              <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                <Squelette largeur="5.5rem" hauteur="0.8rem" />
                <Squelette largeur="4.5rem" hauteur="1.9rem" className="rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        {/* Squelettes tabulaires desktop (>= md) */}
        <div className="hidden space-y-3 md:block">
          <div className="flex items-center gap-4 border-b border-border/80 pb-3">
            <Squelette largeur="14%" hauteur="0.8rem" />
            <Squelette largeur="30%" hauteur="0.8rem" />
            <Squelette largeur="16%" hauteur="0.8rem" />
            <Squelette largeur="14%" hauteur="0.8rem" />
            <Squelette largeur="14%" hauteur="0.8rem" />
            <Squelette largeur="12%" hauteur="0.8rem" />
          </div>
          {indices.map((index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-border/50 py-2.5 last:border-b-0"
            >
              <div className="w-[14%] space-y-1.5">
                <Squelette largeur="80%" hauteur="0.9rem" />
                <Squelette largeur="60%" hauteur="0.7rem" />
              </div>
              <div className="w-[30%] space-y-1.5">
                <Squelette largeur="88%" hauteur="0.95rem" />
                <Squelette largeur="62%" hauteur="0.75rem" />
              </div>
              <Squelette largeur="16%" hauteur="0.85rem" />
              <Squelette largeur="14%" hauteur="1.35rem" className="rounded-full" />
              <Squelette largeur="14%" hauteur="1.35rem" className="rounded-full" />
              <div className="flex w-[12%] justify-end gap-1.5">
                <Squelette largeur="3.8rem" hauteur="1.85rem" className="rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Carte>
  )
}

export default SqueletteListe
