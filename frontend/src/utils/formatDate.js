import { lireLangueActive, obtenirLocalePourLangue } from '@/i18n/traduction'

/**
 * Fonctions utilitaires de formatage et de calcul de dates localisées (fr-FR / en-US / ar-MA).
 * La locale "ar-MA" avec numérotation latine garantit des chiffres 0-9 cohérents avec les KPIs et SLA.
 */

const CACHE_FORMATEURS = {}

function obtenirFormateurs(langue = lireLangueActive()) {
  const locale = obtenirLocalePourLangue(langue)
  if (!CACHE_FORMATEURS[locale]) {
    const optionsNumeriques = langue === 'ar' ? { numberingSystem: 'latn' } : {}
    CACHE_FORMATEURS[locale] = {
      date: new Intl.DateTimeFormat(locale, {
        ...optionsNumeriques,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      dateHeure: new Intl.DateTimeFormat(locale, {
        ...optionsNumeriques,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      heure: new Intl.DateTimeFormat(locale, {
        ...optionsNumeriques,
        hour: '2-digit',
        minute: '2-digit',
      }),
      moisCourt: new Intl.DateTimeFormat(locale, {
        ...optionsNumeriques,
        month: 'short',
      }),
      relatif:
        typeof Intl.RelativeTimeFormat === 'function'
          ? new Intl.RelativeTimeFormat(locale, {
              ...optionsNumeriques,
              numeric: 'auto',
              style: 'short',
            })
          : null,
    }
  }
  return CACHE_FORMATEURS[locale]
}

/**
 * Formate une date ISO en date lisible selon la langue active (ex. "24 déc. 2026" / "Dec 24, 2026").
 */
export function formaterDate(dateIso, langue = lireLangueActive()) {
  if (!dateIso) return '—'
  const date = new Date(dateIso)
  if (Number.isNaN(date.getTime())) return '—'
  return obtenirFormateurs(langue).date.format(date)
}

/**
 * Formate une date ISO avec l'heure selon la langue active.
 */
export function formaterDateHeure(dateIso, langue = lireLangueActive()) {
  if (!dateIso) return '—'
  const date = new Date(dateIso)
  if (Number.isNaN(date.getTime())) return '—'
  return obtenirFormateurs(langue).dateHeure.format(date)
}

/**
 * Formate une plage de dates de manière compacte selon la langue active.
 */
export function formaterPlageDates(dateDebutIso, dateFinIso, langue = lireLangueActive()) {
  if (!dateDebutIso || !dateFinIso) return '—'
  const debut = new Date(dateDebutIso)
  const fin = new Date(dateFinIso)
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime())) return '—'

  const formateurs = obtenirFormateurs(langue)
  const memeJour =
    debut.getFullYear() === fin.getFullYear() &&
    debut.getMonth() === fin.getMonth() &&
    debut.getDate() === fin.getDate()

  if (memeJour) {
    return `${formateurs.date.format(debut)} · ${formateurs.heure.format(debut)} – ${formateurs.heure.format(fin)}`
  }
  const fleche = langue === 'ar' ? '←' : '→'
  return `${formateurs.date.format(debut)} ${fleche} ${formateurs.date.format(fin)}`
}

/**
 * Formate une durée relative localisée (fr-FR / en-US / ar-MA) à partir d'une date ISO.
 */
export function formaterDateRelative(dateIso, langue = lireLangueActive()) {
  if (!dateIso) return '—'
  const date = new Date(dateIso)
  if (Number.isNaN(date.getTime())) return '—'

  const formateurRelatif = obtenirFormateurs(langue).relatif
  if (!formateurRelatif) return formaterDateHeure(dateIso, langue)

  const ecartSecondes = Math.round((date.getTime() - Date.now()) / 1000)
  const absolu = Math.abs(ecartSecondes)

  if (absolu < 60) return formateurRelatif.format(ecartSecondes, 'second')
  if (absolu < 3600) return formateurRelatif.format(Math.round(ecartSecondes / 60), 'minute')
  if (absolu < 86400) return formateurRelatif.format(Math.round(ecartSecondes / 3600), 'hour')
  return formateurRelatif.format(Math.round(ecartSecondes / 86400), 'day')
}

/**
 * Retourne le jour (ex. "24") et le mois abrégé (ex. "DÉC." / "DEC") pour une vignette calendrier.
 */
export function extraireVignetteDate(dateIso, langue = lireLangueActive()) {
  const date = new Date(dateIso)
  if (Number.isNaN(date.getTime())) return { jour: '--', mois: '---' }

  const jour = String(date.getDate()).padStart(2, '0')
  const mois = obtenirFormateurs(langue).moisCourt.format(date).toUpperCase()
  return { jour, mois }
}

/**
 * Convertit une date ISO vers le format attendu par <input type="datetime-local">
 * ("YYYY-MM-DDTHH:mm" en heure locale).
 */
export function versInputDateTimeLocal(dateIso) {
  if (!dateIso) return ''
  const date = new Date(dateIso)
  if (Number.isNaN(date.getTime())) return ''

  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * Détermine l'état temporel d'un événement : "ARCHIVE", "EN_COURS", "A_VENIR" ou "TERMINE".
 */
export function determinerStatutEvenement(evenement) {
  if (evenement?.archive) return 'ARCHIVE'

  const maintenant = Date.now()
  const debut = new Date(evenement?.dateDebut).getTime()
  const fin = new Date(evenement?.dateFin).getTime()

  if (Number.isNaN(debut) || Number.isNaN(fin)) return 'A_VENIR'
  if (maintenant < debut) return 'A_VENIR'
  if (maintenant > fin) return 'TERMINE'
  return 'EN_COURS'
}
