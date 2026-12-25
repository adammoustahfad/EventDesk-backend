/**
 * Suivi global et léger des opérations asynchrones en cours (requêtes API Symfony
 * via Axios et simulations du mode démonstration).
 *
 * Ce module indépendant de React permet aux intercepteurs Axios et aux services
 * d'alimenter automatiquement ChargementProvider sans couplage circulaire.
 */

let compteurOperationsActives = 0
const ecouteurs = new Set()

function notifierEcouteurs() {
  ecouteurs.forEach((ecouteur) => {
    try {
      ecouteur(compteurOperationsActives)
    } catch {
      // Un abonné défaillant ne doit jamais interrompre la notification des autres.
    }
  })
}

/**
 * Signale le démarrage d'une opération asynchrone (requête HTTP, chargement différé, etc.).
 */
export function demarrerChargementGlobal() {
  compteurOperationsActives += 1
  notifierEcouteurs()
}

/**
 * Signale la fin d'une opération asynchrone (succès ou erreur).
 * Le compteur est borné à 0 pour empêcher tout blocage en cas d'appel redondant.
 */
export function terminerChargementGlobal() {
  if (compteurOperationsActives > 0) {
    compteurOperationsActives -= 1
    notifierEcouteurs()
  }
}

/**
 * Enveloppe une promesse pour incrémenter puis décrémenter le compteur global
 * systématiquement dans un bloc finally (même en cas d'erreur réseau).
 */
export async function suivrePromesseChargement(promesse) {
  demarrerChargementGlobal()
  try {
    return await promesse
  } finally {
    terminerChargementGlobal()
  }
}

/**
 * Retourne le nombre actuel d'opérations asynchrones actives.
 */
export function lireCompteurChargementGlobal() {
  return compteurOperationsActives
}

/**
 * Abonne une fonction de rappel aux variations du compteur global.
 * Retourne la fonction de désabonnement.
 */
export function abonnerChargementGlobal(ecouteur) {
  ecouteurs.add(ecouteur)
  return () => {
    ecouteurs.delete(ecouteur)
  }
}

/**
 * Remet le compteur global à zéro (principalement utile pour isoler les tests unitaires).
 */
export function reinitialiserChargementGlobal() {
  compteurOperationsActives = 0
  notifierEcouteurs()
}
