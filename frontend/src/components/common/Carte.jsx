import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Carte métier EventDesk à ombres multicouches douces et espacements généreux.
 *
 * Props :
 *  - titre       : titre affiché en haut de la carte (optionnel)
 *  - description : sous-titre explicatif sous le titre (optionnel)
 *  - actions     : boutons ou badges affichés à droite du titre (optionnel)
 *  - delai       : décalage de l'animation d'apparition, ex. "100ms" (optionnel)
 *  - sansPadding : true si le contenu gère lui-même ses marges (ex. tableau pleine largeur)
 */
function Carte({ titre, description, actions, delai, sansPadding = false, className, children }) {
  return (
    <Card
      className={cn('anim-apparition gap-0 py-0', className)}
      style={delai ? { '--delai': delai } : undefined}
    >
      {titre && (
        <CardHeader className="border-b border-border/70 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <CardTitle className="text-[15px] font-semibold">{titre}</CardTitle>
            {description && (
              <CardDescription className="mt-0.5 text-xs">{description}</CardDescription>
            )}
          </div>
          {actions && <CardAction>{actions}</CardAction>}
        </CardHeader>
      )}
      <CardContent className={cn(sansPadding ? 'p-0' : 'p-4 sm:p-6')}>{children}</CardContent>
    </Card>
  )
}

export default Carte
