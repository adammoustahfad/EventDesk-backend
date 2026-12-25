import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/**
 * Fenêtre modale EventDesk basée sur shadcn/ui Dialog (Radix UI).
 * Gère automatiquement le focus trap, la fermeture via Échap et l'accessibilité ARIA.
 *
 * Props :
 *  - ouverte     : true pour afficher la modale
 *  - titre       : titre affiché dans l'en-tête
 *  - description : courte phrase d'accompagnement (optionnelle)
 *  - onFermer    : fonction appelée à la fermeture
 *  - pied        : boutons d'action affichés en bas (optionnel)
 *  - grande      : true pour une modale plus large (formulaires complets)
 */
function Modale({ ouverte, titre, description, onFermer, pied, grande = false, children }) {
  return (
    <Dialog
      open={ouverte}
      onOpenChange={(etat) => {
        if (!etat) onFermer()
      }}
    >
      <DialogContent
        className={cn(
          'flex max-h-[90vh] flex-col gap-0 p-0',
          grande ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <DialogHeader className="shrink-0 border-b border-border/80 px-4 py-4 pe-12 text-start sm:px-6">
          <DialogTitle className="text-base font-semibold">{titre}</DialogTitle>
          {description ? (
            <DialogDescription className="text-xs">{description}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{titre}</DialogDescription>
          )}
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>

        {pied && (
          <DialogFooter className="shrink-0 border-t border-border/80 bg-muted/25 px-4 py-3.5 sm:px-6">
            {pied}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default Modale
