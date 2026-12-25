import { describe, expect, it, jest } from '@jest/globals'
import { render, screen } from '@testing-library/react'
import SectionCommentaires from '@/components/tickets/SectionCommentaires'
import { ROLES, STATUTS_TICKET } from '@/utils/constantes'

describe('Composant SectionCommentaires — confidentialité des notes internes (Jest)', () => {
  const commentaires = [
    {
      id: 1,
      auteurNom: 'Karim Alaoui',
      auteurRole: ROLES.CLIENT,
      contenu: 'Commentaire public visible par tous.',
      estInterne: false,
      date: '2026-12-21T10:00:00.000Z',
    },
    {
      id: 2,
      auteurNom: 'Yassine Idrissi',
      auteurRole: ROLES.TECHNICIEN,
      contenu: 'Note technique strictement confidentielle.',
      estInterne: true,
      date: '2026-12-21T10:15:00.000Z',
    },
  ]

  const ticketActif = { id: 101, statut: STATUTS_TICKET.EN_COURS, archive: false }

  it('masque totalement les notes internes et le commutateur pour un Client', () => {
    render(
      <SectionCommentaires
        ticket={ticketActif}
        utilisateur={{ id: 1, role: ROLES.CLIENT }}
        commentaires={commentaires}
        onAjouterCommentaire={jest.fn()}
      />,
    )

    expect(screen.getByText('Commentaire public visible par tous.')).toBeInTheDocument()
    expect(screen.queryByText('Note technique strictement confidentielle.')).not.toBeInTheDocument()
    expect(screen.queryByText(/Note interne \(masquée au client\)/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Réponses rapides/i)).not.toBeInTheDocument()
  })

  it('affiche les notes internes, les filtres et les réponses rapides pour un Technicien', () => {
    render(
      <SectionCommentaires
        ticket={ticketActif}
        utilisateur={{ id: 2, role: ROLES.TECHNICIEN }}
        commentaires={commentaires}
        onAjouterCommentaire={jest.fn()}
      />,
    )

    expect(screen.getByText('Commentaire public visible par tous.')).toBeInTheDocument()
    expect(screen.getByText('Note technique strictement confidentielle.')).toBeInTheDocument()
    expect(screen.getByText(/Note interne \(masquée au client\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Réponses rapides/i)).toBeInTheDocument()
  })

  it('verrouille l’ajout de commentaires sur un ticket clôturé', () => {
    render(
      <SectionCommentaires
        ticket={{ id: 108, statut: STATUTS_TICKET.CLOTURE, archive: false }}
        utilisateur={{ id: 3, role: ROLES.ORGANISATEUR }}
        commentaires={commentaires}
        onAjouterCommentaire={jest.fn()}
      />,
    )

    expect(screen.getByText(/l'ajout de commentaires est désactivé/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Publier le commentaire/i })).not.toBeInTheDocument()
  })
})
