import { describe, expect, it } from '@jest/globals'
import {
  archiverEvenementDemo,
  creerEvenementDemo,
  trouverEvenementDemo,
} from '@/services/mock/evenementsDemo'
import {
  ajouterCommentaireDemo,
  creerTicketDemo,
  recupererCommentairesDemo,
  recupererHistoriqueDemo,
} from '@/services/mock/ticketsDemo'
import { PRIORITES, ROLES } from '@/utils/constantes'

describe('Services de démonstration Événements & Tickets (Jest)', () => {
  const organisateur = { id: 3, nom: 'Salma Bennani', role: ROLES.ORGANISATEUR }
  const client = { id: 1, nom: 'Karim Alaoui', role: ROLES.CLIENT }

  it('crée un événement actif, incrémente son compteur lors de la création d’un ticket et empêche la création sur un événement archivé', () => {
    const evenementCree = creerEvenementDemo(
      {
        titre: 'Conférence Tests Jest',
        description: 'Atelier de validation automatisée.',
        dateDebut: '2026-12-29T09:00',
        dateFin: '2026-12-29T18:00',
        lieu: 'Salle B12',
      },
      organisateur,
    )

    expect(evenementCree.archive).toBe(false)
    expect(evenementCree.nombreTickets).toBe(0)

    const ticketCree = creerTicketDemo(
      {
        titre: 'Écran principal noir en salle B12',
        description: 'Aucun signal HDMI détecté.',
        evenementId: evenementCree.id,
        priorite: PRIORITES.HAUTE,
      },
      client,
    )
    expect(ticketCree.reference).toMatch(/^TCK-2026-\d+$/)

    // Le compteur de l'événement doit avoir été incrémenté automatiquement.
    const evenementActualise = trouverEvenementDemo(evenementCree.id)
    expect(evenementActualise.nombreTickets).toBe(1)

    // L'archivage conserve l'événement mais interdit tout nouveau ticket.
    const archive = archiverEvenementDemo(evenementCree.id)
    expect(archive.archive).toBe(true)

    expect(() =>
      creerTicketDemo(
        {
          titre: 'Tentative sur événement archivé',
          description: 'Doit être refusé.',
          evenementId: evenementCree.id,
          priorite: PRIORITES.BASSE,
        },
        client,
      ),
    ).toThrow(/événement actif/i)
  })

  it('garantit la confidentialité stricte : notes internes et tickets hors périmètre inaccessibles', () => {
    const technicien = { id: 2, nom: 'Yassine Idrissi', role: ROLES.TECHNICIEN }

    const notesClient = recupererCommentairesDemo(101, client)
    const notesEquipe = recupererCommentairesDemo(101, organisateur)

    expect(notesClient.length).toBeGreaterThan(0)
    expect(notesClient.every((c) => c.estInterne === false)).toBe(true)
    expect(notesEquipe.some((c) => c.estInterne === true)).toBe(true)

    // Même si un appel tente de créer une note interne en tant que Client, le service la force en public.
    const commentaireClient = ajouterCommentaireDemo(101, 'Message test Jest', true, client)
    expect(commentaireClient.estInterne).toBe(false)

    // Une note interne ajoutée par le Technicien ne doit jamais fuiter dans l'historique du Client.
    ajouterCommentaireDemo(101, 'Diagnostic privé Jest', true, technicien)
    const historiqueClient = recupererHistoriqueDemo(101, client)
    const historiqueTech = recupererHistoriqueDemo(101, technicien)
    expect(historiqueClient.every((entree) => !entree.estInterne)).toBe(true)
    expect(historiqueClient.some((entree) => /note interne/i.test(entree.action))).toBe(false)
    expect(historiqueTech.some((entree) => entree.estInterne === true)).toBe(true)

    // Accès strict : un Client est bloqué sur le ticket d'un autre demandeur (103),
    // et un Technicien est bloqué sur un ticket affecté à un collègue (102).
    expect(() => recupererCommentairesDemo(103, client)).toThrow(/autorisation/i)
    expect(() => recupererHistoriqueDemo(103, client)).toThrow(/autorisation/i)
    expect(() => recupererCommentairesDemo(102, technicien)).toThrow(/autorisation/i)
  })
})
