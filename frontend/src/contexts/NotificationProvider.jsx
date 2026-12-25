import { useCallback, useEffect, useMemo, useState } from 'react'
import { NotificationContext } from './NotificationContext'
import { useAuth } from '../hooks/useAuth'
import { useLangue } from '../hooks/useLangue'
import { useMercure } from '../hooks/useMercure'
import { useToast } from '../hooks/useToast'
import notificationService, { normaliserNotification } from '../services/notificationService'

const CLE_PREFERENCES_NOTIFS = 'eventdesk-preferences-notifications'
const EVENEMENT_PREFERENCES_NOTIFS = 'eventdesk:preferences-notifications'

// Lit la préférence utilisateur permettant d'activer ou couper le flux temps réel Mercure.
function lirePreferenceMercureActive() {
  try {
    const brut = localStorage.getItem(CLE_PREFERENCES_NOTIFS)
    if (!brut) return true
    const preferences = JSON.parse(brut)
    return preferences?.tempsReelMercure !== false
  } catch {
    return true
  }
}

/**
 * Fournit la liste des notifications, le compteur de non lues et les actions
 * (marquer comme lue, tout lire, réception temps réel Mercure) à toute l'application.
 */
function NotificationProvider({ children }) {
  const { utilisateur, estConnecte } = useAuth()
  const { t } = useLangue()
  const toast = useToast()

  const [notifications, setNotifications] = useState([])
  const [chargement, setChargement] = useState(false)
  const [mercureAutorise, setMercureAutorise] = useState(lirePreferenceMercureActive)

  // Resynchronise l'autorisation Mercure dès que la préférence change dans /profil ou un autre onglet.
  useEffect(() => {
    function synchroniserPreferenceMercure() {
      setMercureAutorise(lirePreferenceMercureActive())
    }

    function gererStorage(evenement) {
      if (evenement.key === CLE_PREFERENCES_NOTIFS) {
        synchroniserPreferenceMercure()
      }
    }

    window.addEventListener(EVENEMENT_PREFERENCES_NOTIFS, synchroniserPreferenceMercure)
    window.addEventListener('storage', gererStorage)
    return () => {
      window.removeEventListener(EVENEMENT_PREFERENCES_NOTIFS, synchroniserPreferenceMercure)
      window.removeEventListener('storage', gererStorage)
    }
  }, [])

  // Charge les notifications dès qu'un utilisateur se connecte ou change de rôle démo.
  useEffect(() => {
    if (!estConnecte || !utilisateur) {
      return undefined
    }

    let composantActif = true

    async function chargerNotifications() {
      setChargement(true)
      try {
        const liste = await notificationService.recupererNotifications(utilisateur)
        if (composantActif) setNotifications(liste)
      } catch {
        // Silencieux dans le header : la page /notifications affichera l'erreur si besoin.
      } finally {
        if (composantActif) setChargement(false)
      }
    }

    chargerNotifications()
    return () => {
      composantActif = false
    }
  }, [estConnecte, utilisateur])

  // Abonnement temps réel Mercure (actif uniquement en mode API Symfony et si la préférence est active).
  const { statutConnexion: statutMercure } = useMercure({
    topic: utilisateur ? `eventdesk/users/${utilisateur.id}/notifications` : '',
    actif: estConnecte && mercureAutorise,
    onMessage: (notificationBrute) => {
      const nouvelleNotification = normaliserNotification(notificationBrute)
      setNotifications((actuelles) => [nouvelleNotification, ...actuelles])
      toast.info(nouvelleNotification.message || t('notifications.toastRecueDefaut'))
    },
  })

  const marquerCommeLue = useCallback(
    async (id, options = {}) => {
      setNotifications((actuelles) =>
        actuelles.map((n) => (n.id === id ? { ...n, lue: true } : n)),
      )
      try {
        await notificationService.marquerCommeLue(id)
        if (options.afficherToast) {
          toast.info(t('notifications.toastLue'))
        }
      } catch {
        // L'état reste cohérent côté UI ; sera resynchronisé au prochain chargement.
      }
    },
    [toast, t],
  )

  const marquerToutesCommeLues = useCallback(async () => {
    setNotifications((actuelles) => actuelles.map((n) => ({ ...n, lue: true })))
    try {
      await notificationService.marquerToutesCommeLues(utilisateur)
      toast.succes(t('notifications.toastToutesLues'))
    } catch (erreur) {
      toast.erreur(erreur.message || t('notifications.toastErreurMiseAJour'))
    }
  }, [utilisateur, toast, t])

  // Permet de démontrer l'arrivée d'une notification temps réel en mode démonstration.
  const simulerReceptionTempsReel = useCallback(() => {
    const nouvelle = notificationService.simulerNotificationTempsReel(utilisateur)
    if (!nouvelle) return
    setNotifications((actuelles) => [nouvelle, ...actuelles])
    toast.avertissement(nouvelle.message)
  }, [utilisateur, toast])

  const notificationsVisibles = useMemo(
    () => (estConnecte ? notifications : []),
    [estConnecte, notifications],
  )

  const nombreNonLues = useMemo(
    () => notificationsVisibles.filter((n) => !n.lue).length,
    [notificationsVisibles],
  )

  const valeur = useMemo(
    () => ({
      notifications: notificationsVisibles,
      nombreNonLues,
      chargement,
      statutMercure,
      marquerCommeLue,
      marquerToutesCommeLues,
      simulerReceptionTempsReel,
    }),
    [
      notificationsVisibles,
      nombreNonLues,
      chargement,
      statutMercure,
      marquerCommeLue,
      marquerToutesCommeLues,
      simulerReceptionTempsReel,
    ],
  )

  return <NotificationContext.Provider value={valeur}>{children}</NotificationContext.Provider>
}

export default NotificationProvider
