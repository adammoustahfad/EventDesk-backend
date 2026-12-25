import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation, extraireCollectionApi } from './apiHelpers'
import {
  creerUtilisateurDemo,
  listerUtilisateursDemo,
  modifierUtilisateurDemo,
} from './mock/utilisateursAdminDemo'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { ROLES } from '../utils/constantes'
import { creerErreurAccesRefuse, peutGererUtilisateurs } from '../utils/permissions'

/**
 * Service de gestion des utilisateurs (administration) et du profil personnel.
 *
 * RÈGLE MÉTIER EVENTDESK (§3.1) :
 * L'inscription est réalisée uniquement par l'Administrateur (pas d'auto-inscription publique).
 *
 * ENDPOINTS SYMFONY ATTENDUS (à confirmer avec l'équipe backend) :
 * - GET   /utilisateurs        : liste des utilisateurs (ROLE_ADMIN)
 * - POST  /utilisateurs        : création administrative d'un compte (ROLE_ADMIN)
 * - PATCH /utilisateurs/{id}   : modification d'un utilisateur ou de son rôle (ROLE_ADMIN)
 * - PATCH /me                  : mise à jour du profil personnel (ajout hors cahier des charges initial)
 * - POST  /me/mot-de-passe     : changement du mot de passe personnel (endpoint hypothétique)
 */

function normaliserUtilisateurAdmin(brut) {
  const roles = Array.isArray(brut.roles) ? brut.roles : []
  const rolePrincipal =
    brut.role ?? roles.find((r) => Object.values(ROLES).includes(r)) ?? ROLES.CLIENT

  return {
    id: brut.id,
    nom: brut.nom ?? brut.name ?? '',
    email: brut.email ?? '',
    role: rolePrincipal,
    actif: brut.actif ?? brut.isActive ?? true,
    telephone: brut.telephone ?? '',
    departement: brut.departement ?? '',
    dateCreation: brut.dateCreation ?? brut.createdAt ?? '',
    ticketsCrees: brut.ticketsCrees ?? 0,
    ticketsTraites: brut.ticketsTraites ?? 0,
  }
}

async function recupererUtilisateurs(utilisateur = null) {
  if (utilisateur && !peutGererUtilisateurs(utilisateur)) {
    throw creerErreurAccesRefuse("Seul l'Administrateur peut consulter et gérer les comptes.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(240)
    return listerUtilisateursDemo()
  }

  try {
    const reponse = await api.get('/utilisateurs')
    return extraireCollectionApi(reponse.data).map(normaliserUtilisateurAdmin)
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

async function creerUtilisateur(donnees, utilisateur = null) {
  if (utilisateur && !peutGererUtilisateurs(utilisateur)) {
    throw creerErreurAccesRefuse("Seul l'Administrateur peut créer un compte utilisateur.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(340)
    return creerUtilisateurDemo(donnees)
  }

  try {
    const reponse = await api.post('/utilisateurs', {
      nom: donnees.nom.trim(),
      email: donnees.email.trim(),
      role: donnees.role,
      mot_de_passe: donnees.motDePasse,
      telephone: donnees.telephone?.trim() || undefined,
      departement: donnees.departement?.trim() || undefined,
    })
    return normaliserUtilisateurAdmin(reponse.data)
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

async function modifierUtilisateur(id, donnees, utilisateur = null) {
  if (utilisateur && !peutGererUtilisateurs(utilisateur)) {
    throw creerErreurAccesRefuse("Seul l'Administrateur peut modifier un compte ou son rôle.")
  }

  if (MODE_DEMONSTRATION) {
    await attendreSimulation(300)
    const modifie = modifierUtilisateurDemo(id, donnees)
    if (!modifie) throw new Error('Utilisateur introuvable.')
    return modifie
  }

  try {
    const reponse = await api.patch(`/utilisateurs/${id}`, {
      nom: donnees.nom?.trim(),
      email: donnees.email?.trim(),
      role: donnees.role,
      actif: donnees.actif,
      telephone: donnees.telephone?.trim(),
      departement: donnees.departement?.trim(),
    })
    return normaliserUtilisateurAdmin(reponse.data)
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

/**
 * Met à jour les informations autorisées du profil personnel (hors rôle).
 */
async function mettreAJourMonProfil(utilisateurId, donnees) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(320)
    const modifie = modifierUtilisateurDemo(utilisateurId, {
      nom: donnees.nom,
      telephone: donnees.telephone,
      departement: donnees.departement,
    })
    return (
      modifie ?? {
        id: utilisateurId,
        nom: donnees.nom.trim(),
        telephone: donnees.telephone?.trim() || '',
        departement: donnees.departement?.trim() || '',
      }
    )
  }

  try {
    const reponse = await api.patch('/me', {
      nom: donnees.nom.trim(),
      telephone: donnees.telephone?.trim() || undefined,
      departement: donnees.departement?.trim() || undefined,
    })
    return normaliserUtilisateurAdmin(reponse.data)
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

/**
 * Change le mot de passe de l'utilisateur connecté (endpoint Symfony hypothétique).
 */
async function changerMonMotDePasse(motDePasseActuel, nouveauMotDePasse) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(350)
    if (!motDePasseActuel) {
      throw new Error('Veuillez saisir votre mot de passe actuel.')
    }
    return { message: 'Mot de passe mis à jour (simulation en mode démonstration).' }
  }

  try {
    const reponse = await api.post('/me/mot-de-passe', {
      current_password: motDePasseActuel,
      new_password: nouveauMotDePasse,
    })
    return { message: reponse.data?.message || 'Votre mot de passe a été modifié.' }
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

const userService = {
  recupererUtilisateurs,
  creerUtilisateur,
  modifierUtilisateur,
  mettreAJourMonProfil,
  changerMonMotDePasse,
}

export default userService
