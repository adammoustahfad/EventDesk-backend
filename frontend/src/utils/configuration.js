/**
 * Configuration générale de l'application.
 *
 * Toutes les variables d'environnement (fichier ".env") sont lues ici, à un seul endroit.
 * Le reste du code importe ce fichier au lieu d'utiliser directement "import.meta.env".
 */

// URL de base de l'API REST Symfony.
export const URL_API = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

// URL du hub Mercure (notifications en temps réel). Vide = Mercure désactivé.
export const URL_MERCURE = import.meta.env.VITE_MERCURE_URL ?? ''

// Mode démonstration : tant que le backend n'est pas prêt, les services
// utilisent des données fictives. Pour appeler le vrai backend, mettre
// VITE_USE_MOCK_API=false dans le fichier ".env".
export const MODE_DEMONSTRATION = import.meta.env.VITE_USE_MOCK_API !== 'false'
