import { ROLES } from '../../utils/constantes'

/**
 * Liste FICTIVE d'utilisateurs réservée au MODE DÉMONSTRATION (VITE_USE_MOCK_API=true)
 * pour la page d'administration /utilisateurs.
 * Aucun mot de passe n'est stocké dans ces objets.
 */
const UTILISATEURS_ADMIN_INITIAUX = [
  {
    id: 1,
    nom: 'Karim Alaoui',
    email: 'karim.alaoui@exemple.test',
    role: ROLES.CLIENT,
    actif: true,
    telephone: '+212 6 11 22 33 44',
    departement: 'Participant externe',
    dateCreation: '2026-09-12T09:30:00.000Z',
    ticketsCrees: 6,
    ticketsTraites: 0,
  },
  {
    id: 2,
    nom: 'Yassine Idrissi',
    email: 'yassine.idrissi@exemple.test',
    role: ROLES.TECHNICIEN,
    actif: true,
    telephone: '+212 6 22 33 44 55',
    departement: 'Audiovisuel & Réseaux',
    dateCreation: '2026-09-02T08:15:00.000Z',
    ticketsCrees: 0,
    ticketsTraites: 28,
  },
  {
    id: 3,
    nom: 'Salma Bennani',
    email: 'salma.bennani@exemple.test',
    role: ROLES.ORGANISATEUR,
    actif: true,
    telephone: '+212 6 33 44 55 66',
    departement: 'Direction Événementielle',
    dateCreation: '2026-09-01T08:00:00.000Z',
    ticketsCrees: 2,
    ticketsTraites: 0,
  },
  {
    id: 4,
    nom: 'Admin EventDesk',
    email: 'admin@exemple.test',
    role: ROLES.ADMINISTRATEUR,
    actif: true,
    telephone: '+212 6 00 11 22 33',
    departement: 'Systèmes d’Information',
    dateCreation: '2026-08-20T08:00:00.000Z',
    ticketsCrees: 0,
    ticketsTraites: 0,
  },
  {
    id: 12,
    nom: 'Nadia Benali',
    email: 'nadia.benali@exemple.test',
    role: ROLES.TECHNICIEN,
    actif: true,
    telephone: '+212 6 44 55 66 77',
    departement: 'Logistique & Accès',
    dateCreation: '2026-09-05T10:20:00.000Z',
    ticketsCrees: 0,
    ticketsTraites: 19,
  },
  {
    id: 13,
    nom: 'Omar Tazi',
    email: 'omar.tazi@exemple.test',
    role: ROLES.TECHNICIEN,
    actif: true,
    telephone: '+212 6 55 66 77 88',
    departement: 'Sonorisation & Scène',
    dateCreation: '2026-09-06T11:10:00.000Z',
    ticketsCrees: 0,
    ticketsTraites: 24,
  },
  {
    id: 14,
    nom: 'Hajar Mansouri',
    email: 'hajar.mansouri@exemple.test',
    role: ROLES.TECHNICIEN,
    actif: true,
    telephone: '+212 6 66 77 88 99',
    departement: 'Infrastructure & Énergie',
    dateCreation: '2026-09-08T14:00:00.000Z',
    ticketsCrees: 0,
    ticketsTraites: 15,
  },
  {
    id: 21,
    nom: 'Lina Chraibi',
    email: 'lina.chraibi@exemple.test',
    role: ROLES.CLIENT,
    actif: true,
    telephone: '+212 6 77 88 99 00',
    departement: 'Étudiante 3IIR',
    dateCreation: '2026-10-03T16:40:00.000Z',
    ticketsCrees: 3,
    ticketsTraites: 0,
  },
  {
    id: 22,
    nom: 'Mehdi Rami',
    email: 'mehdi.rami@exemple.test',
    role: ROLES.ORGANISATEUR,
    actif: false,
    telephone: '+212 6 88 99 00 11',
    departement: 'Relations Entreprises',
    dateCreation: '2026-09-18T12:00:00.000Z',
    ticketsCrees: 1,
    ticketsTraites: 0,
  },
]

let utilisateursMemoire = UTILISATEURS_ADMIN_INITIAUX.map((u) => ({ ...u }))
let prochainIdUtilisateur = 30

export function listerUtilisateursDemo() {
  return utilisateursMemoire.map((u) => ({ ...u }))
}

/**
 * Vérifie si une adresse e-mail est déjà utilisée par un compte en mémoire (mode démo).
 */
export function emailExisteDansDemo(email) {
  const emailNormalise = String(email ?? '').trim().toLowerCase()
  if (!emailNormalise) return false
  return utilisateursMemoire.some((u) => u.email.toLowerCase() === emailNormalise)
}

/**
 * Réinitialise la liste en mémoire aux comptes initiaux (utile pour l'isolation des tests).
 */
export function reinitialiserUtilisateursAdminDemo() {
  utilisateursMemoire = UTILISATEURS_ADMIN_INITIAUX.map((u) => ({ ...u }))
  prochainIdUtilisateur = 30
}

export function creerUtilisateurDemo(donnees) {
  const emailNormalise = donnees.email.trim().toLowerCase()
  const dejaExistant = utilisateursMemoire.some(
    (u) => u.email.toLowerCase() === emailNormalise,
  )
  if (dejaExistant) {
    throw new Error('Un compte existe déjà avec cette adresse e-mail.')
  }

  // Remarque sécurité : le mot de passe temporaire n'est jamais conservé côté frontend.
  const nouveau = {
    id: prochainIdUtilisateur,
    nom: donnees.nom.trim(),
    email: donnees.email.trim(),
    role: donnees.role,
    actif: true,
    telephone: donnees.telephone?.trim() || '',
    departement: donnees.departement?.trim() || '',
    dateCreation: new Date().toISOString(),
    ticketsCrees: 0,
    ticketsTraites: 0,
  }
  prochainIdUtilisateur += 1
  utilisateursMemoire = [nouveau, ...utilisateursMemoire]
  return { ...nouveau }
}

export function modifierUtilisateurDemo(id, donnees) {
  const identifiant = Number(id)
  const emailNormalise = donnees.email?.trim().toLowerCase()

  if (emailNormalise) {
    const doublon = utilisateursMemoire.some(
      (u) => u.id !== identifiant && u.email.toLowerCase() === emailNormalise,
    )
    if (doublon) {
      throw new Error('Cette adresse e-mail est déjà utilisée par un autre compte.')
    }
  }

  let modifie = null
  utilisateursMemoire = utilisateursMemoire.map((u) => {
    if (u.id !== identifiant) return u
    modifie = {
      ...u,
      nom: donnees.nom !== undefined ? donnees.nom.trim() : u.nom,
      email: donnees.email !== undefined ? donnees.email.trim() : u.email,
      role: donnees.role !== undefined ? donnees.role : u.role,
      actif: donnees.actif !== undefined ? Boolean(donnees.actif) : u.actif,
      telephone: donnees.telephone !== undefined ? donnees.telephone.trim() : u.telephone,
      departement: donnees.departement !== undefined ? donnees.departement.trim() : u.departement,
    }
    return modifie
  })

  return modifie ? { ...modifie } : null
}
