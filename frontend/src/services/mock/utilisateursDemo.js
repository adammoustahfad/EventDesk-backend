import { ROLES } from '../../utils/constantes'

/**
 * Comptes FICTIFS réservés exclusivement au MODE DÉMONSTRATION (VITE_USE_MOCK_API=true).
 *
 * IMPORTANT :
 * - Ce fichier n'est jamais utilisé quand l'application est connectée à Symfony.
 * - Aucun vrai mot de passe n'existe ici : il s'agit uniquement d'un mot de passe
 *   de démonstration public permettant à l'équipe de tester les 4 rôles sans backend.
 */

export const MOT_DE_PASSE_DEMO = 'EventDesk2026!'

export const UTILISATEURS_DEMO = {
  [ROLES.CLIENT]: {
    id: 1,
    nom: 'Karim Alaoui',
    email: 'karim.alaoui@exemple.test',
    role: ROLES.CLIENT,
    descriptionDemo: 'Consulte les événements, crée et suit ses tickets.',
  },
  [ROLES.TECHNICIEN]: {
    id: 2,
    nom: 'Yassine Idrissi',
    email: 'yassine.idrissi@exemple.test',
    role: ROLES.TECHNICIEN,
    descriptionDemo: 'Traite les tickets affectés, ajoute des notes internes.',
  },
  [ROLES.ORGANISATEUR]: {
    id: 3,
    nom: 'Salma Bennani',
    email: 'salma.bennani@exemple.test',
    role: ROLES.ORGANISATEUR,
    descriptionDemo: 'Gère les événements, qualifie et affecte les tickets.',
  },
  [ROLES.ADMINISTRATEUR]: {
    id: 4,
    nom: 'Admin EventDesk',
    email: 'admin@exemple.test',
    role: ROLES.ADMINISTRATEUR,
    descriptionDemo: 'Gère les utilisateurs, rôles, SLA et paramètres.',
  },
}

// Liste ordonnée des 4 comptes fictifs (utile pour l'affichage sur la page de connexion).
export const LISTE_UTILISATEURS_DEMO = [
  UTILISATEURS_DEMO[ROLES.CLIENT],
  UTILISATEURS_DEMO[ROLES.TECHNICIEN],
  UTILISATEURS_DEMO[ROLES.ORGANISATEUR],
  UTILISATEURS_DEMO[ROLES.ADMINISTRATEUR],
]

/**
 * Recherche un utilisateur fictif à partir de son adresse e-mail (sans tenir compte des majuscules).
 */
export function trouverUtilisateurDemoParEmail(email) {
  const emailNormalise = email.trim().toLowerCase()
  return (
    LISTE_UTILISATEURS_DEMO.find(
      (utilisateur) => utilisateur.email.toLowerCase() === emailNormalise,
    ) ?? null
  )
}
