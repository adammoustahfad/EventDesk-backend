import { Loader2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useLangue } from '../../hooks/useLangue'

/**
 * Boîte de dialogue de confirmation basée sur shadcn/ui AlertDialog (Radix UI).
 * Utilisée avant toute action critique (archiver un événement, clôturer ou réouvrir un ticket).
 *
 * Props :
 *  - ouverte, titre, message : contenu de la confirmation
 *  - libelleConfirmer        : texte du bouton de validation
 *  - variante                : "danger" | "destructive" | "primary" | "default"
 *  - chargement              : true pendant que l'action asynchrone s'exécute
 *  - onConfirmer / onAnnuler : callbacks de validation ou d'annulation
 */
function ModaleConfirmation({
  ouverte,
  titre,
  message,
  libelleConfirmer,
  variante = 'primary',
  chargement = false,
  onConfirmer,
  onAnnuler,
}) {
  const { t } = useLangue()
  const texteConfirmer = libelleConfirmer || t('commun.confirmer')
  const varianteBouton =
    variante === 'danger' || variante === 'destructive' ? 'destructive' : 'default'

  return (
    <AlertDialog
      open={ouverte}
      onOpenChange={(etat) => {
        if (!etat && !chargement) onAnnuler()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titre}</AlertDialogTitle>
          <AlertDialogDescription>{message}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button type="button" variant="outline" disabled={chargement} onClick={onAnnuler}>
            {t('commun.annuler')}
          </Button>
          <Button
            type="button"
            variant={varianteBouton}
            disabled={chargement}
            onClick={onConfirmer}
          >
            {chargement && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {texteConfirmer}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export default ModaleConfirmation
