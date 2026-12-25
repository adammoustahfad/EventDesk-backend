import { lireLangueActive, traduire } from '@/i18n/traduction'
import { DELAIS_SLA_EN_HEURES, STATUTS_TICKET } from './constantes'

/**
 * Fonctions utilitaires d'affichage des délais SLA côté frontend (localisées FR / EN).
 *
 * RAPPEL MÉTIER :
 * Les échéances officielles sont calculées par le backend Symfony selon la priorité
 * (Critique : 2 h, Haute : 8 h, Moyenne : 24 h, Basse : 72 h).
 * Ces fonctions servent uniquement à présenter le temps restant, la progression
 * et l'alerte visuelle à partir des dates retournées par l'API.
 */

// Formate une durée (en minutes positives) en texte court lisible (ex. "2 h 15", "3 j 4 h" / "3 d 4 h").
export function formaterDureeMinutes(totalMinutes, langue = lireLangueActive()) {
  const minutesAbs = Math.max(1, Math.round(Math.abs(totalMinutes)))
  const jours = Math.floor(minutesAbs / (60 * 24))
  const heures = Math.floor((minutesAbs % (60 * 24)) / 60)
  const minutes = minutesAbs % 60

  const uniteJour = traduire('sla.jourUnite', langue)
  const uniteHeure = traduire('sla.heureUnite', langue)
  const uniteMinute = traduire('sla.minuteUnite', langue)

  if (jours > 0) {
    return heures > 0 ? `${jours} ${uniteJour} ${heures} ${uniteHeure}` : `${jours} ${uniteJour}`
  }
  if (heures > 0) {
    return minutes > 0
      ? `${heures} ${uniteHeure} ${String(minutes).padStart(2, '0')}`
      : `${heures} ${uniteHeure}`
  }
  return `${minutes} ${uniteMinute}`
}

/**
 * Calcule l'état visuel du SLA d'un ticket :
 *  - estTermine     : ticket déjà Résolu ou Clôturé
 *  - enRetard       : échéance dépassée sur un ticket encore actif
 *  - procheEcheance : au moins `seuilAlertePourcent` % du délai écoulé (alerte orange, défaut 75 %)
 *  - pourcentage    : progression du temps écoulé (0 à 100)
 *  - libelle        : texte explicite localisé à afficher à l'utilisateur
 */
export function evaluerEtatSla(ticket, seuilAlertePourcent = 75, langue = lireLangueActive()) {
  const estTermine =
    ticket.statut === STATUTS_TICKET.RESOLU || ticket.statut === STATUTS_TICKET.CLOTURE

  const debutMs = new Date(ticket.dateCreation).getTime()
  const echeanceMs = new Date(ticket.echeance).getTime()
  const maintenantMs = Date.now()

  if (Number.isNaN(echeanceMs)) {
    return {
      estTermine,
      enRetard: false,
      procheEcheance: false,
      pourcentage: 0,
      variante: 'neutre',
      libelle: traduire('sla.nonDefinie', langue),
    }
  }

  if (estTermine) {
    const finMs = ticket.dateResolution ? new Date(ticket.dateResolution).getTime() : debutMs
    const depasse = !Number.isNaN(finMs) && finMs > echeanceMs
    return {
      estTermine: true,
      enRetard: depasse,
      procheEcheance: false,
      pourcentage: 100,
      variante: depasse ? 'attention' : 'succes',
      libelle: depasse
        ? traduire('sla.resoluHorsDelai', langue)
        : traduire('sla.respecte', langue),
    }
  }

  const dureeTotaleMs = Math.max(
    60 * 1000,
    !Number.isNaN(debutMs) && echeanceMs > debutMs
      ? echeanceMs - debutMs
      : (DELAIS_SLA_EN_HEURES[ticket.priorite] ?? 24) * 3600 * 1000,
  )
  const ecouleMs = Math.max(
    0,
    maintenantMs - (Number.isNaN(debutMs) ? echeanceMs - dureeTotaleMs : debutMs),
  )
  const restantMs = echeanceMs - maintenantMs
  const pourcentage = Math.min(100, Math.round((ecouleMs / dureeTotaleMs) * 100))

  if (restantMs <= 0) {
    return {
      estTermine: false,
      enRetard: true,
      procheEcheance: false,
      pourcentage: 100,
      variante: 'danger',
      libelle: traduire('sla.retardDe', langue, {
        duree: formaterDureeMinutes(-restantMs / 60000, langue),
      }),
    }
  }

  const seuilEffectif =
    typeof seuilAlertePourcent === 'number' && !Number.isNaN(seuilAlertePourcent)
      ? Math.min(100, Math.max(1, seuilAlertePourcent))
      : 75
  const procheEcheance = pourcentage >= seuilEffectif
  return {
    estTermine: false,
    enRetard: false,
    procheEcheance,
    pourcentage,
    variante: procheEcheance ? 'attention' : 'succes',
    libelle: traduire('sla.restantes', langue, {
      duree: formaterDureeMinutes(restantMs / 60000, langue),
    }),
  }
}
