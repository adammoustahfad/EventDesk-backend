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
 * Extrait un identifiant numérique depuis :
 *  - un entier ou chaîne numérique (ex. 5, "5") ;
 *  - un objet entité (ex. { id: 5 }) ;
 *  - une IRI API Platform (ex. "/api/users/5", "/api/events/12").
 */
export function extraireIdDepuisIri(valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return null
  if (typeof valeur === 'number') return Number.isFinite(valeur) ? valeur : null
  if (typeof valeur === 'object') return extraireIdDepuisIri(valeur.id ?? valeur['@id'])
  if (typeof valeur === 'string') {
    const correspondance = valeur.match(/(\d+)\s*$/)
    return correspondance ? Number(correspondance[1]) : null
  }
  return null
}

/**
 * Extrait le nom lisible d'une relation API Platform (objet imbriqué ou IRI simple).
 */
export function extraireNomDepuisRelation(valeur, repli = '') {
  if (!valeur) return repli
  if (typeof valeur === 'object') {
    return valeur.nom ?? valeur.name ?? valeur.titre ?? valeur.title ?? repli
  }
  return repli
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
