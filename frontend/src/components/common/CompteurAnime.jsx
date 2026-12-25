import { useEffect, useRef, useState } from 'react'

// Vérifie si l'utilisateur a activé la réduction des animations sur son système.
function animationsReduites() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/**
 * Affiche un nombre qui s'incrémente doucement jusqu'à sa valeur finale
 * (utilisé pour les indicateurs chiffrés des tableaux de bord).
 *
 * Anime depuis la dernière valeur affichée (et non depuis 0) afin d'éviter tout
 * flash visuel lorsqu'un compteur évolue dynamiquement (ex. 7 -> 8 après création).
 * Respecte automatiquement la préférence système "prefers-reduced-motion".
 *
 * Props :
 *  - valeur  : nombre cible à afficher
 *  - dureeMs : durée de l'animation en millisecondes (500 ms par défaut)
 *  - suffixe : texte optionnel après le chiffre (ex. " %", " h")
 */
function CompteurAnime({ valeur, dureeMs = 500, suffixe = '' }) {
  const nombreCible = Number(valeur) || 0
  const sauterAnimation = animationsReduites() || dureeMs <= 0
  const [valeurAffichee, setValeurAffichee] = useState(() => (sauterAnimation ? nombreCible : 0))
  const valeurPrecedenteRef = useRef(sauterAnimation ? nombreCible : 0)

  useEffect(() => {
    if (sauterAnimation) {
      valeurPrecedenteRef.current = nombreCible
      return undefined
    }

    const valeurDepart = valeurPrecedenteRef.current
    const ecart = nombreCible - valeurDepart
    if (ecart === 0) return undefined

    let identifiantFrame = 0
    const debut = performance.now()
    // Adapte la durée pour les petits incréments (ex. +1) afin de rester instantané.
    const dureeEffective = Math.abs(ecart) <= 2 ? Math.min(dureeMs, 180) : dureeMs

    function animer(instant) {
      const progression = Math.min(1, (instant - debut) / dureeEffective)
      // Courbe "ease-out" : démarre vite puis ralentit en approchant du chiffre final.
      const progressionDouce = 1 - Math.pow(1 - progression, 3)
      const prochaineValeur = Math.round(valeurDepart + ecart * progressionDouce)

      valeurPrecedenteRef.current = prochaineValeur
      setValeurAffichee(prochaineValeur)

      if (progression < 1) {
        identifiantFrame = window.requestAnimationFrame(animer)
      }
    }

    identifiantFrame = window.requestAnimationFrame(animer)
    return () => window.cancelAnimationFrame(identifiantFrame)
  }, [nombreCible, dureeMs, sauterAnimation])

  const valeurFinale = sauterAnimation ? nombreCible : valeurAffichee

  return (
    <span data-valeur={nombreCible}>
      {valeurFinale.toLocaleString('fr-FR')}
      {suffixe}
    </span>
  )
}

export default CompteurAnime
