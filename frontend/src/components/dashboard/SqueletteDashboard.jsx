import Carte from '@/components/common/Carte'
import Squelette from '@/components/common/Squelette'

/**
 * Squelette affiché pendant le chargement des statistiques du tableau de bord
 * (au démarrage ou lors d'un changement de période).
 */
function SqueletteDashboard() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label="Chargement du tableau de bord"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((index) => (
          <Carte key={index}>
            <Squelette largeur="55%" hauteur="0.85rem" className="mb-2.5" />
            <Squelette largeur="35%" hauteur="1.75rem" className="mb-2.5" />
            <Squelette largeur="70%" hauteur="0.75rem" />
          </Carte>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Carte>
            <Squelette largeur="45%" hauteur="1.1rem" className="mb-4" />
            <Squelette hauteur="250px" />
          </Carte>
        </div>
        <div className="lg:col-span-5">
          <Carte>
            <Squelette largeur="50%" hauteur="1.1rem" className="mb-4" />
            <Squelette hauteur="250px" />
          </Carte>
        </div>
      </div>
    </div>
  )
}

export default SqueletteDashboard
