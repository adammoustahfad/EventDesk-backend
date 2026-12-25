import { describe, expect, it } from 'vitest'
import {
  DELAIS_SLA_EN_HEURES,
  ORDRE_WORKFLOW,
  PRIORITES,
  ROLES,
  STATUTS_TICKET,
} from '@/utils/constantes'
import { evaluerEtatSla, formaterDureeMinutes } from '@/utils/sla'
import { estTransitionAutorisee, recupererTransitionsPossibles } from '@/utils/workflow'

describe('Workflow des tickets EventDesk (Vitest)', () => {
  const client = { id: 1, role: ROLES.CLIENT }
  const autreClient = { id: 99, role: ROLES.CLIENT }
  const technicien = { id: 2, role: ROLES.TECHNICIEN }
  const organisateur = { id: 3, role: ROLES.ORGANISATEUR }
  const admin = { id: 4, role: ROLES.ADMINISTRATEUR }

  it('respecte exactement les 6 étapes officielles du cahier des charges', () => {
    expect(ORDRE_WORKFLOW).toEqual([
      STATUTS_TICKET.NOUVEAU,
      STATUTS_TICKET.OUVERT,
      STATUTS_TICKET.AFFECTE,
      STATUTS_TICKET.EN_COURS,
      STATUTS_TICKET.RESOLU,
      STATUTS_TICKET.CLOTURE,
    ])
  })

  it('autorise uniquement Organisateur et Administrateur à qualifier un ticket Nouveau', () => {
    const ticketNouveau = { id: 10, statut: STATUTS_TICKET.NOUVEAU, demandeurId: 1, archive: false }

    expect(estTransitionAutorisee(ticketNouveau, STATUTS_TICKET.OUVERT, organisateur)).toBe(true)
    expect(estTransitionAutorisee(ticketNouveau, STATUTS_TICKET.OUVERT, admin)).toBe(true)
    expect(estTransitionAutorisee(ticketNouveau, STATUTS_TICKET.OUVERT, client)).toBe(false)
    expect(estTransitionAutorisee(ticketNouveau, STATUTS_TICKET.OUVERT, technicien)).toBe(false)
  })

  it('restreint le démarrage d’un ticket Affecté au technicien concerné (ou pilote)', () => {
    const ticketAffecte = {
      id: 11,
      statut: STATUTS_TICKET.AFFECTE,
      technicienId: 2,
      archive: false,
    }
    const autreTechnicien = { id: 13, role: ROLES.TECHNICIEN }

    expect(estTransitionAutorisee(ticketAffecte, STATUTS_TICKET.EN_COURS, technicien)).toBe(true)
    expect(estTransitionAutorisee(ticketAffecte, STATUTS_TICKET.EN_COURS, autreTechnicien)).toBe(
      false,
    )
    expect(estTransitionAutorisee(ticketAffecte, STATUTS_TICKET.EN_COURS, organisateur)).toBe(true)
  })

  it('permet uniquement au demandeur (ou pilote) de valider la clôture d’un ticket Résolu', () => {
    const ticketResolu = { id: 12, statut: STATUTS_TICKET.RESOLU, demandeurId: 1, archive: false }

    expect(estTransitionAutorisee(ticketResolu, STATUTS_TICKET.CLOTURE, client)).toBe(true)
    expect(estTransitionAutorisee(ticketResolu, STATUTS_TICKET.CLOTURE, autreClient)).toBe(false)
    expect(estTransitionAutorisee(ticketResolu, STATUTS_TICKET.CLOTURE, technicien)).toBe(false)
  })

  it('réserve strictement la réouverture d’un ticket Clôturé au rôle Organisateur', () => {
    const ticketCloture = { id: 13, statut: STATUTS_TICKET.CLOTURE, demandeurId: 1, archive: false }

    expect(estTransitionAutorisee(ticketCloture, STATUTS_TICKET.OUVERT, organisateur)).toBe(true)
    expect(estTransitionAutorisee(ticketCloture, STATUTS_TICKET.OUVERT, admin)).toBe(false)
    expect(estTransitionAutorisee(ticketCloture, STATUTS_TICKET.OUVERT, client)).toBe(false)
    expect(estTransitionAutorisee(ticketCloture, STATUTS_TICKET.OUVERT, technicien)).toBe(false)
  })

  it('bloque toute transition sur un ticket archivé', () => {
    const ticketArchive = { id: 14, statut: STATUTS_TICKET.EN_COURS, archive: true }
    expect(recupererTransitionsPossibles(ticketArchive, organisateur)).toEqual([])
  })
})

describe('Calcul et affichage des SLA (Vitest)', () => {
  it('définit les délais cibles exacts (2 h, 8 h, 24 h, 72 h)', () => {
    expect(DELAIS_SLA_EN_HEURES).toEqual({
      [PRIORITES.CRITIQUE]: 2,
      [PRIORITES.HAUTE]: 8,
      [PRIORITES.MOYENNE]: 24,
      [PRIORITES.BASSE]: 72,
    })
  })

  it('formate lisiblement les durées en minutes, heures et jours', () => {
    expect(formaterDureeMinutes(35)).toBe('35 min')
    expect(formaterDureeMinutes(120)).toBe('2 h')
    expect(formaterDureeMinutes(135)).toBe('2 h 15')
    expect(formaterDureeMinutes(1500)).toBe('1 j 1 h')
  })

  it('détecte un dépassement SLA sur un ticket actif en retard', () => {
    const maintenant = Date.now()
    const etat = evaluerEtatSla({
      statut: STATUTS_TICKET.EN_COURS,
      priorite: PRIORITES.CRITIQUE,
      dateCreation: new Date(maintenant - 3 * 3600 * 1000).toISOString(),
      echeance: new Date(maintenant - 45 * 60 * 1000).toISOString(),
    })

    expect(etat.enRetard).toBe(true)
    expect(etat.variante).toBe('danger')
    expect(etat.pourcentage).toBe(100)
    expect(etat.libelle).toContain('Retard de')
  })

  it('signale un ticket proche de l’échéance dès 75 % du délai écoulé', () => {
    const maintenant = Date.now()
    const etat = evaluerEtatSla({
      statut: STATUTS_TICKET.EN_COURS,
      priorite: PRIORITES.HAUTE,
      dateCreation: new Date(maintenant - 7 * 3600 * 1000).toISOString(),
      echeance: new Date(maintenant + 1 * 3600 * 1000).toISOString(),
    })

    expect(etat.enRetard).toBe(false)
    expect(etat.procheEcheance).toBe(true)
    expect(etat.variante).toBe('attention')
    expect(etat.pourcentage).toBeGreaterThanOrEqual(75)
  })

  it('distingue un ticket résolu dans les délais d’un ticket résolu hors délai', () => {
    const creation = '2026-12-20T09:00:00.000Z'
    const echeance = '2026-12-20T17:00:00.000Z'

    const respecte = evaluerEtatSla({
      statut: STATUTS_TICKET.RESOLU,
      priorite: PRIORITES.HAUTE,
      dateCreation: creation,
      echeance,
      dateResolution: '2026-12-20T15:00:00.000Z',
    })
    expect(respecte.estTermine).toBe(true)
    expect(respecte.enRetard).toBe(false)
    expect(respecte.libelle).toBe('Respecté')

    const horsDelai = evaluerEtatSla({
      statut: STATUTS_TICKET.CLOTURE,
      priorite: PRIORITES.HAUTE,
      dateCreation: creation,
      echeance,
      dateResolution: '2026-12-20T19:00:00.000Z',
    })
    expect(horsDelai.estTermine).toBe(true)
    expect(horsDelai.enRetard).toBe(true)
    expect(horsDelai.libelle).toBe('Résolu hors délai')
  })
})
