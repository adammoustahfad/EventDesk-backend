/**
 * Fonctions utilitaires de mise en forme de texte réutilisées dans toute l'interface.
 */

/**
 * Calcule jusqu'à deux initiales en majuscules à partir d'un nom complet.
 * Exemple : "Salma Bennani" → "SB".
 */
export function calculerInitiales(nomComplet) {
  return (nomComplet || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0].toUpperCase())
    .join('')
}
