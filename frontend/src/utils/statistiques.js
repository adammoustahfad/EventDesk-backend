import { lireLangueActive, traduire } from '@/i18n/traduction'
import { ORDRE_WORKFLOW, obtenirLibellePriorite, obtenirLibelleStatut } from './constantes'
import { formaterDateHeure } from './formatDate'

/**
 * Fonctions utilitaires analytiques du tableau de bord EventDesk :
 *  - calcul des variations vs période précédente avec polarité sémantique ;
 *  - calcul et formatage du temps moyen de résolution (MTTR) ;
 *  - export CSV natif des statistiques (UTF-8 BOM, protection CSV injection).
 */

/**
 * Calcule le pourcentage de variation entier entre une valeur actuelle et une valeur précédente.
 */
export function calculerVariationPourcent(valeurActuelle, valeurPrecedente) {
  const actuelle = Number(valeurActuelle) || 0
  const precedente = Number(valeurPrecedente) || 0

  if (precedente === 0) {
    if (actuelle === 0) return 0
    return actuelle > 0 ? 100 : -100
  }

  return Math.round(((actuelle - precedente) / Math.abs(precedente)) * 100)
}

/**
 * Construit les métadonnées d'un badge de variation vs période précédente.
 *
 * Polarité sémantique (`inverserSens`) :
 *  - `false` (défaut) : une hausse est positive (vert), une baisse est négative (rouge)
 *    — ex. taux de respect SLA, tickets résolus.
 *  - `true` : une baisse est positive (vert), une hausse est négative (rouge)
 *    — ex. tickets en retard SLA, temps moyen de résolution (MTTR).
 */
export function construireBadgeVariation(
  valeurActuelle,
  valeurPrecedente,
  { inverserSens = false, modePoints = false } = {},
) {
  const ecart = modePoints
    ? Math.round((Number(valeurActuelle) || 0) - (Number(valeurPrecedente) || 0))
    : calculerVariationPourcent(valeurActuelle, valeurPrecedente)

  const signe = ecart > 0 ? '+' : ''
  const unite = modePoints ? ' pts' : ' %'
  const libelle = `${signe}${ecart}${unite}`

  if (ecart === 0) {
    return { ecart: 0, libelle: `0${unite}`, sens: 'neutre', fleche: 'stable' }
  }

  const estHausse = ecart > 0
  const estPositif = inverserSens ? !estHausse : estHausse

  return {
    ecart,
    libelle,
    sens: estPositif ? 'positif' : 'negatif',
    fleche: estHausse ? 'haut' : 'bas',
  }
}

/**
 * Calcule le temps moyen de résolution (MTTR, en minutes) à partir d'une liste de tickets
 * possédant `dateCreation` et `dateResolution`. Retourne `null` si aucun ticket exploitable.
 */
export function calculerMttrMinutes(tickets = []) {
  if (!Array.isArray(tickets) || tickets.length === 0) return null

  let sommeMinutes = 0
  let compteurValides = 0

  tickets.forEach((ticket) => {
    if (!ticket?.dateCreation || !ticket?.dateResolution) return
    const debut = new Date(ticket.dateCreation).getTime()
    const fin = new Date(ticket.dateResolution).getTime()
    if (Number.isNaN(debut) || Number.isNaN(fin) || fin <= debut) return

    sommeMinutes += (fin - debut) / 60000
    compteurValides += 1
  })

  if (compteurValides === 0) return null
  return Math.round(sommeMinutes / compteurValides)
}

/**
 * Formate une durée MTTR en minutes vers un libellé court localisé (ex. "3 h 35", "45 min", "1 j 4 h").
 */
export function formaterMttr(minutes, langue = lireLangueActive()) {
  if (typeof minutes !== 'number' || Number.isNaN(minutes) || minutes <= 0) {
    return '—'
  }

  const totalMinutes = Math.round(minutes)
  const jours = Math.floor(totalMinutes / (60 * 24))
  const heures = Math.floor((totalMinutes % (60 * 24)) / 60)
  const resteMinutes = totalMinutes % 60

  const uniteJour = traduire('sla.jourUnite', langue)
  const uniteHeure = traduire('sla.heureUnite', langue)
  const uniteMinute = traduire('sla.minuteUnite', langue)

  if (jours > 0) {
    return heures > 0 ? `${jours} ${uniteJour} ${heures} ${uniteHeure}` : `${jours} ${uniteJour}`
  }
  if (heures > 0) {
    return resteMinutes > 0
      ? `${heures} ${uniteHeure} ${String(resteMinutes).padStart(2, '0')}`
      : `${heures} ${uniteHeure}`
  }
  return `${totalMinutes} ${uniteMinute}`
}

// Échappe proprement une cellule CSV et neutralise toute formule tableur (protection CSV injection).
function echapperCelluleCsv(valeur) {
  let texte = String(valeur ?? '')
    .replace(/\r?\n/g, ' ')
    .trim()

  if (/^[=+\-@\t\r]/.test(texte)) {
    texte = `'${texte}`
  }

  if (/[;"\n]/.test(texte)) {
    return `"${texte.replace(/"/g, '""')}"`
  }

  return texte
}

function ligneCsv(colonnes) {
  return colonnes.map(echapperCelluleCsv).join(';')
}

/**
 * Construit le contenu CSV complet (UTF-8 BOM, séparateur `;`) des statistiques du tableau de bord.
 */
export function genererContenuCsvStatistiques(
  donnees,
  { periodeLibelle = '', evenementLibelle = '', langue = lireLangueActive() } = {},
) {
  if (!donnees?.indicateurs) return ''
  const ind = donnees.indicateurs
  const prec = donnees.periodePrecedente ?? {}
  const libellesCsv = {
    fr: {
      dateExport: "Date d'export",
      periode: 'Période',
      perimetre: 'Périmètre événement',
      indicateur: 'Indicateur',
      actuelle: 'Valeur actuelle',
      precedente: 'Période précédente',
      variation: 'Variation',
      volume: 'Volume',
      part: 'Part (%)',
    },
    en: {
      dateExport: 'Export date',
      periode: 'Period',
      perimetre: 'Event scope',
      indicateur: 'Indicator',
      actuelle: 'Current value',
      precedente: 'Previous period',
      variation: 'Change',
      volume: 'Count',
      part: 'Share (%)',
    },
    ar: {
      dateExport: 'تاريخ التصدير',
      periode: 'الفترة',
      perimetre: 'نطاق الفعالية',
      indicateur: 'المؤشر',
      actuelle: 'القيمة الحالية',
      precedente: 'الفترة السابقة',
      variation: 'التغير',
      volume: 'العدد',
      part: 'النسبة (%)',
    },
  }
  const ent = libellesCsv[langue] ?? libellesCsv.fr

  const lignes = [
    ligneCsv([traduire('dashboard.rapportStatsTitre', langue)]),
    ligneCsv([ent.dateExport, formaterDateHeure(new Date().toISOString(), langue)]),
    ligneCsv([ent.periode, periodeLibelle || donnees.periode || '']),
    ligneCsv([ent.perimetre, evenementLibelle || traduire('dashboard.tousEvenements', langue)]),
    '',
    ligneCsv([ent.indicateur, ent.actuelle, ent.precedente, ent.variation]),
    ligneCsv([
      traduire('dashboard.kpi.totalTickets', langue),
      ind.totalTickets,
      prec.totalTickets ?? '',
      prec.totalTickets !== undefined
        ? construireBadgeVariation(ind.totalTickets, prec.totalTickets).libelle
        : '',
    ]),
    ligneCsv([
      traduire('dashboard.kpi.enRetardSla', langue),
      ind.enRetard,
      prec.enRetard ?? '',
      prec.enRetard !== undefined
        ? construireBadgeVariation(ind.enRetard, prec.enRetard, { inverserSens: true }).libelle
        : '',
    ]),
    ligneCsv([
      traduire('dashboard.kpi.respectSla', langue),
      `${ind.tauxRespectSla} %`,
      prec.tauxRespectSla !== undefined ? `${prec.tauxRespectSla} %` : '',
      prec.tauxRespectSla !== undefined
        ? construireBadgeVariation(ind.tauxRespectSla, prec.tauxRespectSla, {
            modePoints: true,
          }).libelle
        : '',
    ]),
    ligneCsv([
      traduire('dashboard.kpi.mttrTitre', langue),
      formaterMttr(ind.mttrMinutes, langue),
      prec.mttrMinutes !== undefined ? formaterMttr(prec.mttrMinutes, langue) : '',
      prec.mttrMinutes !== undefined
        ? construireBadgeVariation(ind.mttrMinutes, prec.mttrMinutes, {
            inverserSens: true,
          }).libelle
        : '',
    ]),
    '',
    ligneCsv([traduire('dashboard.statutsTitre', langue), ent.volume, ent.part]),
  ]

  const totalStatuts = Math.max(1, ind.totalTickets)
  ORDRE_WORKFLOW.forEach((statut) => {
    const volume = donnees.parStatut?.[statut] ?? 0
    lignes.push(
      ligneCsv([
        obtenirLibelleStatut(statut, langue),
        volume,
        `${Math.round((volume / totalStatuts) * 100)} %`,
      ]),
    )
  })

  if (Array.isArray(donnees.parPriorite) && donnees.parPriorite.length > 0) {
    lignes.push('')
    lignes.push(ligneCsv([traduire('dashboard.prioritesTitre', langue), ent.volume, ent.part]))
    donnees.parPriorite.forEach((item) => {
      lignes.push(
        ligneCsv([
          obtenirLibellePriorite(item.priorite, langue),
          item.total,
          `${Math.round((item.total / totalStatuts) * 100)} %`,
        ]),
      )
    })
  }

  if (Array.isArray(donnees.chargeTechniciens) && donnees.chargeTechniciens.length > 0) {
    lignes.push('')
    lignes.push(
      ligneCsv([
        traduire('dashboard.colTechnicien', langue),
        traduire('dashboard.chargeAffectes', langue),
        traduire('dashboard.chargeEnCours', langue),
        traduire('dashboard.chargeEnRetard', langue),
      ]),
    )
    donnees.chargeTechniciens.forEach((tech) => {
      lignes.push(ligneCsv([tech.nom, tech.affectes, tech.enCours, tech.enRetard]))
    })
  }

  return `\uFEFF${lignes.join('\r\n')}`
}

/**
 * Déclenche le téléchargement natif du fichier CSV des statistiques du tableau de bord.
 */
export function telechargerCsvStatistiques(donnees, options = {}) {
  const contenu = genererContenuCsvStatistiques(donnees, options)
  if (!contenu) return

  const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const dateJour = new Date().toISOString().slice(0, 10)

  const lien = document.createElement('a')
  lien.href = url
  lien.download = `eventdesk-statistiques-${donnees.periode ?? '30j'}-${dateJour}.csv`
  document.body.appendChild(lien)
  lien.click()
  document.body.removeChild(lien)

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
