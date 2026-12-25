import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  abonnerChargementGlobal,
  demarrerChargementGlobal,
  lireCompteurChargementGlobal,
  terminerChargementGlobal,
} from '@/utils/suiviChargement'
import { ChargementContext } from './ChargementContext'

/**
 * Fournisseur centralisant l'état de la barre de progression haute (`BarreProgression`).
 *
 * Fonctionnement :
 *  - S'abonne au compteur global (`suiviChargement.js`) alimenté par Axios (mode API),
 *    `attendreSimulation` (mode démonstration), les transitions de route et `React.lazy`.
 *  - Avance progressivement par paliers asymptotiques jusqu'à 92 % tant que des opérations
 *    sont actives, puis conclut proprement à 100 % avec un fondu de sortie fluide.
 *  - Ne reste jamais bloqué en cas d'erreur réseau grâce aux garanties `finally`.
 */
function ChargementProvider({ children }) {
  const [visible, setVisible] = useState(false)
  const [progression, setProgression] = useState(0)
  const [enChargement, setEnChargement] = useState(false)

  const actifRef = useRef(false)
  const intervalleAvanceRef = useRef(null)
  const delaiMasquageRef = useRef(null)
  const delaiReinitRef = useRef(null)
  const delaiTransitionRouteRef = useRef(null)

  const nettoyerMinuteries = useCallback(() => {
    if (intervalleAvanceRef.current) {
      window.clearInterval(intervalleAvanceRef.current)
      intervalleAvanceRef.current = null
    }
    if (delaiMasquageRef.current) {
      window.clearTimeout(delaiMasquageRef.current)
      delaiMasquageRef.current = null
    }
    if (delaiReinitRef.current) {
      window.clearTimeout(delaiReinitRef.current)
      delaiReinitRef.current = null
    }
  }, [])

  const lancerAnimation = useCallback(() => {
    if (delaiMasquageRef.current) {
      window.clearTimeout(delaiMasquageRef.current)
      delaiMasquageRef.current = null
    }
    if (delaiReinitRef.current) {
      window.clearTimeout(delaiReinitRef.current)
      delaiReinitRef.current = null
    }

    actifRef.current = true
    setEnChargement(true)
    setVisible(true)
    setProgression((actuelle) => (actuelle > 15 && actuelle < 90 ? actuelle : 18))

    if (!intervalleAvanceRef.current) {
      intervalleAvanceRef.current = window.setInterval(() => {
        setProgression((actuelle) => {
          if (actuelle >= 92) return 92
          // Progression asymptotique douce : rapide au début, ralentie à l'approche de 92 %.
          const pas = Math.max(1.2, (92 - actuelle) * 0.18)
          return Math.min(92, Math.round((actuelle + pas) * 10) / 10)
        })
      }, 160)
    }
  }, [])

  const conclureAnimation = useCallback(() => {
    if (intervalleAvanceRef.current) {
      window.clearInterval(intervalleAvanceRef.current)
      intervalleAvanceRef.current = null
    }

    if (!actifRef.current) return
    actifRef.current = false
    setEnChargement(false)
    setProgression(100)

    delaiMasquageRef.current = window.setTimeout(() => {
      setVisible(false)
      delaiReinitRef.current = window.setTimeout(() => {
        setProgression(0)
      }, 260)
    }, 200)
  }, [])

  useEffect(() => {
    const gererVariation = (compteur) => {
      if (compteur > 0) {
        lancerAnimation()
      } else {
        conclureAnimation()
      }
    }

    if (lireCompteurChargementGlobal() > 0) {
      gererVariation(lireCompteurChargementGlobal())
    }

    const desabonner = abonnerChargementGlobal(gererVariation)
    return () => {
      desabonner()
      nettoyerMinuteries()
      if (delaiTransitionRouteRef.current) {
        window.clearTimeout(delaiTransitionRouteRef.current)
        delaiTransitionRouteRef.current = null
      }
    }
  }, [lancerAnimation, conclureAnimation, nettoyerMinuteries])

  const demarrerChargement = useCallback(() => {
    demarrerChargementGlobal()
  }, [])

  const terminerChargement = useCallback(() => {
    terminerChargementGlobal()
  }, [])

  const executerAvecChargement = useCallback(async (action) => {
    demarrerChargementGlobal()
    try {
      return await action()
    } finally {
      terminerChargementGlobal()
    }
  }, [])

  // Déclenche une brève impulsion visuelle lors d'un changement de route SPA fluide.
  const declencherTransitionRoute = useCallback(() => {
    if (delaiTransitionRouteRef.current) {
      window.clearTimeout(delaiTransitionRouteRef.current)
      delaiTransitionRouteRef.current = null
      terminerChargementGlobal()
    }

    demarrerChargementGlobal()
    delaiTransitionRouteRef.current = window.setTimeout(() => {
      delaiTransitionRouteRef.current = null
      terminerChargementGlobal()
    }, 180)
  }, [])

  const valeur = useMemo(
    () => ({
      enChargement,
      visible,
      progression,
      demarrerChargement,
      terminerChargement,
      executerAvecChargement,
      declencherTransitionRoute,
    }),
    [
      enChargement,
      visible,
      progression,
      demarrerChargement,
      terminerChargement,
      executerAvecChargement,
      declencherTransitionRoute,
    ],
  )

  return <ChargementContext.Provider value={valeur}>{children}</ChargementContext.Provider>
}

export default ChargementProvider
