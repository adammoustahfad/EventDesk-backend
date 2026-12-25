import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { recupererRouteAccueilPourRole } from '@/utils/permissions'

/**
 * Page affichée quand l'adresse demandée n'existe pas (erreur 404).
 */
function PageIntrouvable() {
  const { utilisateur } = useAuth()
  const { t } = useLangue()
  const routeAccueil = recupererRouteAccueilPourRole(utilisateur?.role)

  return (
    <Carte>
      <EtatVide
        icone={Compass}
        titre={t('erreurs.introuvableTitre')}
        message={t('erreurs.introuvableMsg')}
        action={
          <Button asChild>
            <Link to={routeAccueil} className="no-underline">
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              {t('commun.retourEspace')}
            </Link>
          </Button>
        }
      />
    </Carte>
  )
}

export default PageIntrouvable
