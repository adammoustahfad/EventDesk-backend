import ar from './ar'
import en from './en'
import fr from './fr'

/**
 * Moteur de traduction minimaliste sans dépendance externe pour EventDesk (FR / EN / AR).
 * Utilisable aussi bien dans les composants React (via useLangue) que dans les utilitaires purs.
 */

export const LANGUES_DISPONIBLES = ['fr', 'en', 'ar']
export const LANGUE_DEFAUT = 'fr'
export const CLE_STOCKAGE_LANGUE = 'eventdesk-langue'

export const DICTIONNAIRES = { fr, en, ar }

// Résout un chemin pointé (ex. "tickets.statuts.EN_COURS") dans un objet dictionnaire.
function lireCleImbriquee(dictionnaire, cle) {
  if (!dictionnaire || typeof cle !== 'string') return undefined
  return cle.split('.').reduce((courant, segment) => {
    if (courant && typeof courant === 'object' && segment in courant) {
      return courant[segment]
    }
    return undefined
  }, dictionnaire)
}

/**
 * Lit la langue persistée dans localStorage (français par défaut si absente ou invalide).
 */
export function lireLangueActive() {
  try {
    const valeur = localStorage.getItem(CLE_STOCKAGE_LANGUE)
    return LANGUES_DISPONIBLES.includes(valeur) ? valeur : LANGUE_DEFAUT
  } catch {
    return LANGUE_DEFAUT
  }
}

/**
 * Retourne le sens d'écriture associé à une langue ("rtl" pour l'arabe, "ltr" sinon).
 */
export function obtenirDirectionPourLangue(langue = lireLangueActive()) {
  return langue === 'ar' ? 'rtl' : 'ltr'
}

/**
 * Retourne la locale Intl associée à la langue active ("fr-FR", "en-US" ou "ar-MA").
 * La locale "ar-MA" conserve des chiffres latins (0-9) cohérents avec les KPIs et SLA.
 */
export function obtenirLocalePourLangue(langue = lireLangueActive()) {
  if (langue === 'en') return 'en-US'
  if (langue === 'ar') return 'ar-MA'
  return 'fr-FR'
}

/**
 * Traduit une clé pointée (ex. "auth.connexionTitre") dans la langue demandée,
 * avec repli automatique sur le français puis sur la clé brute si introuvable,
 * et interpolation optionnelle des variables `{{nom}}`.
 */
export function traduire(cle, langue = LANGUE_DEFAUT, params = null) {
  const codeLangue = DICTIONNAIRES[langue] ? langue : LANGUE_DEFAUT
  let valeur = lireCleImbriquee(DICTIONNAIRES[codeLangue], cle)

  if (valeur === undefined && codeLangue !== LANGUE_DEFAUT) {
    valeur = lireCleImbriquee(DICTIONNAIRES[LANGUE_DEFAUT], cle)
  }

  if (valeur === undefined) {
    return cle
  }

  if (typeof valeur !== 'string' || !params) {
    return valeur
  }

  return valeur.replace(/\{\{(\w+)\}\}/g, (_, nomVariable) =>
    params[nomVariable] !== undefined && params[nomVariable] !== null
      ? String(params[nomVariable])
      : `{{${nomVariable}}}`,
  )
}
