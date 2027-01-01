import api, { extraireMessageErreurApi } from './api'
import { attendreSimulation } from './apiHelpers'
import { MODE_DEMONSTRATION } from '../utils/configuration'
import { DELAIS_SLA_EN_HEURES, PRIORITES } from '../utils/constantes'

/**
 * Service de gestion des paramètres SLA et workflow (réservé à l'Administrateur).
 *
 * ENDPOINTS SYMFONY ATTENDUS (hypothétiques, à aligner avec le backend) :
 * - GET /parametres/sla-workflow
 * - PUT /parametres/sla-workflow
 */

// Valeurs par défaut issues du cahier des charges (§3.3).
export const PARAMETRES_SLA_DEFAUT = {
  delaisHeures: {
    [PRIORITES.CRITIQUE]: DELAIS_SLA_EN_HEURES[PRIORITES.CRITIQUE],
    [PRIORITES.HAUTE]: DELAIS_SLA_EN_HEURES[PRIORITES.HAUTE],
    [PRIORITES.MOYENNE]: DELAIS_SLA_EN_HEURES[PRIORITES.MOYENNE],
    [PRIORITES.BASSE]: DELAIS_SLA_EN_HEURES[PRIORITES.BASSE],
  },
  seuilAlertePourcent: 75,
  alerteEmailDepassement: true,
  alerteTempsReelMercure: true,
  motifObligatoireReouverture: true,
  clotureAutoApresJours: 7,
}

let parametresMemoire = {
  ...PARAMETRES_SLA_DEFAUT,
  delaisHeures: { ...PARAMETRES_SLA_DEFAUT.delaisHeures },
}

async function recupererParametres() {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(240)
    return {
      ...parametresMemoire,
      delaisHeures: { ...parametresMemoire.delaisHeures },
    }
  }

  try {
    const reponse = await api.get('/parametres/sla-workflow')
    return reponse.data
  } catch (erreur) {
    // Tant que GET /parametres/sla-workflow n'est pas exposé côté Symfony, affiche les valeurs SLA du cahier des charges.
    if (erreur?.response?.status === 404) {
      return {
        ...PARAMETRES_SLA_DEFAUT,
        delaisHeures: { ...PARAMETRES_SLA_DEFAUT.delaisHeures },
      }
    }
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

async function enregistrerParametres(nouveauxParametres) {
  if (MODE_DEMONSTRATION) {
    await attendreSimulation(320)
    parametresMemoire = {
      ...nouveauxParametres,
      delaisHeures: { ...nouveauxParametres.delaisHeures },
    }
    return {
      ...parametresMemoire,
      delaisHeures: { ...parametresMemoire.delaisHeures },
    }
  }

  try {
    const reponse = await api.put('/parametres/sla-workflow', nouveauxParametres)
    return reponse.data
  } catch (erreur) {
    throw new Error(erreur.messageUtilisateur || extraireMessageErreurApi(erreur))
  }
}

const parametreService = {
  recupererParametres,
  enregistrerParametres,
}

export default parametreService
