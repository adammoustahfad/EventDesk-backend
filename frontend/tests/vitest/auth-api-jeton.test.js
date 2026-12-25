import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extraireCollectionApi } from '@/services/apiHelpers'
import { normaliserNotification } from '@/services/notificationService'
import { PRIORITES, ROLES, STATUTS_TICKET } from '@/utils/constantes'
import { genererContenuCsvTickets } from '@/utils/exportTickets'
import {
  EVENEMENT_SESSION_EXPIREE,
  calculerTempsRestantJeton,
  creerJetonDemonstration,
  decoderPayloadJwt,
  emettreExpirationSession,
  enregistrerJeton,
  estJetonExpire,
  estStockeDansLocalStorage,
  lireJeton,
  supprimerJeton,
} from '@/utils/gestionJeton'
import { evaluerEtatSla } from '@/utils/sla'

describe('Gestion isolée du jeton JWT — gestionJeton.js (Vitest)', () => {
  const utilisateurExemple = {
    id: 7,
    nom: 'Salma Bennani',
    email: 'salma.bennani@exemple.test',
    role: ROLES.ORGANISATEUR,
  }

  beforeEach(() => {
    supprimerJeton()
  })

  afterEach(() => {
    supprimerJeton()
  })

  it('crée et décode un jeton JWT de démonstration avec ses métadonnées et son expiration', () => {
    const jeton = creerJetonDemonstration(utilisateurExemple, 3600)
    const payload = decoderPayloadJwt(jeton)

    expect(payload).not.toBeNull()
    expect(payload.sub).toBe('7')
    expect(payload.username).toBe('salma.bennani@exemple.test')
    expect(payload.roles).toEqual([ROLES.ORGANISATEUR])
    expect(estJetonExpire(jeton)).toBe(false)
    expect(calculerTempsRestantJeton(jeton)).toBeGreaterThan(3500 * 1000)
  })

  it('détecte correctement un jeton mal formé ou déjà expiré', () => {
    const jetonExpire = creerJetonDemonstration(utilisateurExemple, -60)

    expect(decoderPayloadJwt('jeton-invalide')).toBeNull()
    expect(estJetonExpire(null)).toBe(true)
    expect(estJetonExpire(jetonExpire)).toBe(true)
    expect(calculerTempsRestantJeton(jetonExpire)).toBe(0)
  })

  it('gère le stockage sessionStorage vs localStorage et nettoie complètement à la suppression', () => {
    const jeton = creerJetonDemonstration(utilisateurExemple)

    enregistrerJeton(jeton, false)
    expect(lireJeton()).toBe(jeton)
    expect(estStockeDansLocalStorage()).toBe(false)

    enregistrerJeton(jeton, true)
    expect(lireJeton()).toBe(jeton)
    expect(estStockeDansLocalStorage()).toBe(true)

    supprimerJeton()
    expect(lireJeton()).toBeNull()
    expect(estStockeDansLocalStorage()).toBe(false)
  })

  it('émet l’événement global de fin de session', () => {
    const ecouteur = vi.fn()
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, ecouteur)

    emettreExpirationSession()

    expect(ecouteur).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENEMENT_SESSION_EXPIREE, ecouteur)
  })
})

describe('Utilitaires API Platform — apiHelpers.js (Vitest)', () => {
  it('extrait une collection depuis un tableau brut, API Platform 3, API Platform 4 ou { data }', () => {
    expect(extraireCollectionApi([{ id: 1 }])).toEqual([{ id: 1 }])
    expect(extraireCollectionApi({ 'hydra:member': [{ id: 2 }] })).toEqual([{ id: 2 }])
    expect(extraireCollectionApi({ member: [{ id: 3 }] })).toEqual([{ id: 3 }])
    expect(extraireCollectionApi({ data: [{ id: 4 }] })).toEqual([{ id: 4 }])
    expect(extraireCollectionApi(null)).toEqual([])
    expect(extraireCollectionApi({})).toEqual([])
  })
})

describe('Client Axios et gestion des erreurs — api.js (Vitest)', () => {
  afterEach(() => {
    supprimerJeton()
    vi.restoreAllMocks()
  })

  it('extrait des messages lisibles en français pour erreurs réseau, timeout et statuts HTTP / Hydra', async () => {
    const { extraireMessageErreurApi } = await import('@/services/api')

    expect(extraireMessageErreurApi(null)).toMatch(/erreur inattendue/i)
    expect(extraireMessageErreurApi({ code: 'ECONNABORTED' })).toMatch(/trop de temps/i)
    expect(extraireMessageErreurApi({})).toMatch(/Impossible de contacter le serveur/i)
    expect(
      extraireMessageErreurApi({
        response: { status: 422, data: { 'hydra:description': 'Le titre est obligatoire.' } },
      }),
    ).toBe('Le titre est obligatoire.')
    expect(
      extraireMessageErreurApi({ response: { status: 403, data: {} } }),
    ).toMatch(/droits nécessaires/i)
    expect(
      extraireMessageErreurApi({ response: { status: 500, data: {} } }),
    ).toMatch(/erreur interne/i)
  })

  it('déclenche l’expiration de session sur 401 sur une route protégée, mais PAS sur /login_check', async () => {
    const { default: api } = await import('@/services/api')
    const ecouteurExpiration = vi.fn()
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, ecouteurExpiration)

    const gestionnaireErreur = api.interceptors.response.handlers[0].rejected

    // 1. Une erreur 401 sur /login_check signifie « identifiants incorrects », pas session expirée.
    await expect(
      gestionnaireErreur({
        config: { url: '/login_check' },
        response: { status: 401, data: { message: 'Identifiants invalides.' } },
      }),
    ).rejects.toMatchObject({ messageUtilisateur: 'Identifiants invalides.' })
    expect(ecouteurExpiration).not.toHaveBeenCalled()

    // 2. Une erreur 401 sur /tickets doit supprimer le jeton et émettre EVENEMENT_SESSION_EXPIREE.
    enregistrerJeton(
      creerJetonDemonstration({ id: 1, email: 'test@exemple.test', role: ROLES.CLIENT }),
    )
    await expect(
      gestionnaireErreur({
        config: { url: '/tickets' },
        response: { status: 401, data: {} },
      }),
    ).rejects.toMatchObject({
      messageUtilisateur: 'Authentification requise ou session expirée.',
    })
    expect(lireJeton()).toBeNull()
    expect(ecouteurExpiration).toHaveBeenCalledTimes(1)

    window.removeEventListener(EVENEMENT_SESSION_EXPIREE, ecouteurExpiration)
  })
})

describe('Service authService.js en mode API Symfony simulé (Vitest)', () => {
  beforeEach(() => {
    vi.resetModules()
    supprimerJeton()
  })

  afterEach(() => {
    supprimerJeton()
    vi.doUnmock('@/utils/configuration')
    vi.restoreAllMocks()
  })

  it('conserve telephone, departement et le rôle principal renvoyés par GET /me', async () => {
    vi.doMock('@/utils/configuration', () => ({
      URL_API: 'http://localhost:8000/api',
      URL_MERCURE: '',
      MODE_DEMONSTRATION: false,
    }))

    const { default: api } = await import('@/services/api')
    const { default: authService } = await import('@/services/authService')

    const jetonValide = creerJetonDemonstration({
      id: 42,
      email: 'salma.bennani@exemple.test',
      role: ROLES.ORGANISATEUR,
    })

    vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { token: jetonValide } })
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        id: 42,
        nom: 'Salma Bennani',
        email: 'salma.bennani@exemple.test',
        roles: ['ROLE_USER', ROLES.ORGANISATEUR],
        telephone: '+212 6 11 22 33 44',
        departement: 'Coordination événements',
      },
    })

    const utilisateur = await authService.connecter('salma.bennani@exemple.test', 'SecretTest123!')

    expect(utilisateur).toEqual({
      id: 42,
      nom: 'Salma Bennani',
      email: 'salma.bennani@exemple.test',
      role: ROLES.ORGANISATEUR,
      telephone: '+212 6 11 22 33 44',
      departement: 'Coordination événements',
    })
    expect(lireJeton()).toBe(jetonValide)
    // Règle cahier des charges (§3.1) : aucune fonction d'auto-inscription publique.
    expect(authService).not.toHaveProperty('inscrire')
  })
})

describe('Normalisation Mercure, seuil SLA personnalisé et export CSV (Vitest)', () => {
  it('normalise une notification SSE snake_case (date_envoi, ticket_id)', () => {
    const notif = normaliserNotification({
      id: 99,
      type: 'SLA_ALERTE',
      titre: 'Alerte SLA',
      message: 'Le ticket approche de son échéance.',
      lue: 0,
      date_envoi: '2026-12-22T10:00:00.000Z',
      ticket_id: 105,
    })

    expect(notif.lue).toBe(false)
    expect(notif.dateEnvoi).toBe('2026-12-22T10:00:00.000Z')
    expect(notif.lien).toBe('/tickets/105')
  })

  it('prend en compte un seuil d’alerte SLA personnalisé dans evaluerEtatSla', () => {
    const maintenant = Date.now()
    const ticket = {
      statut: STATUTS_TICKET.EN_COURS,
      priorite: PRIORITES.HAUTE,
      dateCreation: new Date(maintenant - 5 * 3600 * 1000).toISOString(),
      echeance: new Date(maintenant + 3 * 3600 * 1000).toISOString(),
    }

    // À ~63 % écoulés : normal au seuil par défaut (75 %), en alerte au seuil 50 %.
    expect(evaluerEtatSla(ticket).procheEcheance).toBe(false)
    expect(evaluerEtatSla(ticket, 50).procheEcheance).toBe(true)
  })

  it('génère un CSV UTF-8 avec BOM, séparateur point-virgule et protection contre les formules', () => {
    const csv = genererContenuCsvTickets([
      {
        reference: 'TCK-2026-101',
        titre: '=HYPERLINK("test"); Panne écran',
        evenementTitre: 'Forum 3IIR',
        demandeurNom: 'Karim Alaoui',
        technicienNom: null,
        priorite: PRIORITES.CRITIQUE,
        statut: STATUTS_TICKET.OUVERT,
        dateCreation: '2026-12-22T09:00:00.000Z',
        echeance: '2026-12-22T11:00:00.000Z',
      },
    ])

    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('Référence;Titre;Événement')
    expect(csv).toContain('Non affecté')
    // La formule dangereuse commençant par "=" est préfixée par une apostrophe.
    expect(csv).toContain(`"'=HYPERLINK(""test""); Panne écran"`)
  })
})
