import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import Carte from '@/components/common/Carte'
import EtatVide from '@/components/common/EtatVide'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'
import { useLangue } from '@/hooks/useLangue'
import { obtenirLibelleRole } from '@/utils/constantes'
import { recupererRouteAccueilPourRole } from '@/utils/permissions'

/**
 * Page affichée lorsqu'un utilisateur connecté tente d'ouvrir une page
 * réservée à un autre rôle (ex. un client qui ouvre /utilisateurs).
 */
function PageAccesRefuse() {
  const { utilisateur } = useAuth()
  const { langue, t } = useLangue()
  const emplacement = useLocation()
  const cheminRefuse = emplacement.state?.cheminRefuse

  const routeAccueil = recupererRouteAccueilPourRole(utilisateur?.role)
  const libelleRole = utilisateur
    ? obtenirLibelleRole(utilisateur.role, langue)
    : t('erreurs.utilisateurDefaut')

  return (
    <Carte>
      <EtatVide
        icone={ShieldAlert}
        titre={t('erreurs.accesRefuseTitre')}
        message={
          cheminRefuse
            ? t('erreurs.accesRefuseAvecChemin', { role: libelleRole, chemin: cheminRefuse })
            : t('erreurs.accesRefuseGenerique', { role: libelleRole })
        }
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

export default PageAccesRefuse
