import { lireLangueActive, traduire } from '@/i18n/traduction'
import { obtenirLibellePriorite, obtenirLibelleStatut } from './constantes'
import { formaterDateHeure } from './formatDate'
import { evaluerEtatSla } from './sla'

/**
 * Fonctions utilitaires natives d'export CSV pour la liste filtrée des tickets.
 * Aucune dépendance externe : utilise le BOM UTF-8 et le séparateur « ; »
 * afin d'assurer une ouverture directe sans problème d'accents dans Excel.
 */

// Échappe proprement une cellule CSV et neutralise les formules tableur (protection CSV injection).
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

/**
 * Construit le contenu CSV complet (UTF-8 avec BOM) à partir d'une liste de tickets.
 */
export function genererContenuCsvTickets(tickets = [], langue = lireLangueActive()) {
  const entetesLocalises = {
    fr: { titre: 'Titre', etatSla: 'État SLA', dateCreation: 'Date de création' },
    en: { titre: 'Title', etatSla: 'SLA Status', dateCreation: 'Creation date' },
    ar: { titre: 'العنوان', etatSla: 'حالة SLA', dateCreation: 'تاريخ الإنشاء' },
  }
  const libelles = entetesLocalises[langue] ?? entetesLocalises.fr

  const entetes = [
    traduire('tickets.colReference', langue),
    libelles.titre,
    traduire('tickets.evenement', langue),
    traduire('tickets.demandeur', langue),
    traduire('tickets.colTechnicien', langue),
    traduire('tickets.colPriorite', langue),
    traduire('tickets.colStatut', langue),
    libelles.etatSla,
    traduire('tickets.colEcheanceSla', langue),
    libelles.dateCreation,
  ]

  const lignes = tickets.map((ticket) => {
    const etatSla = evaluerEtatSla(ticket, 75, langue)
    return [
      ticket.reference,
      ticket.titre,
      ticket.evenementTitre,
      ticket.demandeurNom,
      ticket.technicienNom || traduire('commun.nonAffecte', langue),
      obtenirLibellePriorite(ticket.priorite, langue),
      obtenirLibelleStatut(ticket.statut, langue),
      etatSla.libelle,
      formaterDateHeure(ticket.echeance, langue),
      formaterDateHeure(ticket.dateCreation, langue),
    ]
      .map(echapperCelluleCsv)
      .join(';')
  })

  return `\uFEFF${[entetes.map(echapperCelluleCsv).join(';'), ...lignes].join('\r\n')}`
}

/**
 * Déclenche le téléchargement natif d'un fichier CSV des tickets filtrés dans le navigateur.
 */
export function telechargerCsvTickets(tickets = [], langue = lireLangueActive()) {
  const contenu = genererContenuCsvTickets(tickets, langue)
  const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const dateJour = new Date().toISOString().slice(0, 10)
  const lien = document.createElement('a')
  lien.href = url
  lien.download = `eventdesk-tickets-${dateJour}.csv`
  document.body.appendChild(lien)
  lien.click()
  document.body.removeChild(lien)

  // Libère l'URL temporaire une fois le téléchargement lancé.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
