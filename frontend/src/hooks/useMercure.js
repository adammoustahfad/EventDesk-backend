import { useEffect, useRef, useState } from 'react'
import { MODE_DEMONSTRATION, URL_MERCURE } from '../utils/configuration'

/**
 * Hook dédié à l'abonnement temps réel via le hub Mercure (protocole Server-Sent Events).
 *
 * Fonctionnement :
 * - En mode démonstration (VITE_USE_MOCK_API=true) ou si VITE_MERCURE_URL est vide :
 *   aucune connexion réseau n'est ouverte (statut "simulation" ou "inactif").
 * - En mode API Symfony : ouvre un flux EventSource vers le topic personnel de
 *   l'utilisateur (ex. "https://eventdesk.local/users/{id}/notifications") et transmet
 *   chaque nouvelle notification à la fonction onMessage.
 *
 * Note sécurité Mercure :
 * Pour des topics privés, Symfony dépose un cookie "mercureAuthorization" ;
 * l'option { withCredentials: true } transmet ce cookie automatiquement au hub.
 */
export function useMercure({ topic, actif = false, onMessage }) {
  const [statutConnexion, setStatutConnexion] = useState(() =>
    MODE_DEMONSTRATION ? 'simulation' : 'inactif',
  )

  const onMessageRef = useRef(onMessage)
  useEffect(() => {
    onMessageRef.current = onMessage
  })

  useEffect(() => {
    if (MODE_DEMONSTRATION || !actif || !URL_MERCURE || !topic) {
      return undefined
    }

    let sourceEvenements = null
    try {
      const urlHub = new URL(URL_MERCURE)
      urlHub.searchParams.append('topic', topic)

      sourceEvenements = new EventSource(urlHub.toString(), { withCredentials: true })

      sourceEvenements.onopen = () => {
        setStatutConnexion('connecte')
      }

      sourceEvenements.onmessage = (evenement) => {
        try {
          const donnees = JSON.parse(evenement.data)
          onMessageRef.current?.(donnees)
        } catch {
          // Ignore un message mal formé afin de ne pas interrompre le flux.
        }
      }

      sourceEvenements.onerror = () => {
        setStatutConnexion('deconnecte')
      }
    } catch {
      // URL Mercure invalide ou EventSource indisponible.
    }

    return () => {
      sourceEvenements?.close()
    }
  }, [topic, actif])

  return { statutConnexion }
}
