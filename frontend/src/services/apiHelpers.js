import { demarrerChargementGlobal, terminerChargementGlobal } from '../utils/suiviChargement'

/**
 * Fonctions utilitaires partagées par tous les services API Symfony.
 * Centralise la lecture des réponses API Platform (Hydra / JSON) et
 * le délai de simulation du mode démonstration afin d'éviter toute duplication.
 */

/**
 * Extrait le tableau d'éléments d'une réponse API Platform ou REST standard.
 * Compatible avec :
 *  - API Platform 3 (JSON-LD) : { "hydra:member": [...] }
 *  - API Platform 4 (JSON-LD) : { "member": [...] }
 *  - API REST JSON classique  : [...] ou { "data": [...] }
 */
export function extraireCollectionApi(donnees) {
  if (Array.isArray(donnees)) return donnees
  if (Array.isArray(donnees?.['hydra:member'])) return donnees['hydra:member']
  if (Array.isArray(donnees?.member)) return donnees.member
  if (Array.isArray(donnees?.data)) return donnees.data
  return []
}

/**
 * Petit délai utilisé uniquement en MODE DÉMONSTRATION pour rendre visibles
 * la barre de progression globale et les squelettes de chargement.
 */
export function attendreSimulation(dureeMs = 240) {
  demarrerChargementGlobal()
  return new Promise((resoudre) => {
    window.setTimeout(() => {
      terminerChargementGlobal()
      resoudre()
    }, dureeMs)
  })
}
