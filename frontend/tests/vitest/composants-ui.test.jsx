import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventDeskLogo from '@/components/EventDeskLogo'
import EtatVide from '@/components/common/EtatVide'
import Pagination from '@/components/common/Pagination'
import CarteStatistique from '@/components/dashboard/CarteStatistique'
import BadgePriorite from '@/components/tickets/BadgePriorite'
import BadgeStatutTicket from '@/components/tickets/BadgeStatutTicket'
import { PRIORITES, STATUTS_TICKET } from '@/utils/constantes'

describe('Composants UI métier EventDesk (Vitest + Testing Library)', () => {
  it('affiche les badges de priorité et de statut avec les bons libellés', () => {
    render(
      <div>
        <BadgePriorite priorite={PRIORITES.CRITIQUE} />
        <BadgeStatutTicket statut={STATUTS_TICKET.EN_COURS} />
      </div>,
    )

    expect(screen.getByText('Critique')).toBeInTheDocument()
    expect(screen.getByText('En cours')).toBeInTheDocument()
  })

  it('affiche une carte KPI avec sa valeur, son suffixe et son attribut data-kpi', () => {
    render(<CarteStatistique titre="Respect global SLA" valeur={94} suffixe=" %" />)

    const carte = document.querySelector('[data-kpi="Respect global SLA"]')
    expect(carte).not.toBeNull()
    expect(screen.getByText('Respect global SLA')).toBeInTheDocument()
    expect(screen.getByText('94 %')).toBeInTheDocument()
  })

  it('rend un état vide avec son titre, message et bouton d’action cliquable', async () => {
    const utilisateur = userEvent.setup()
    const onAction = vi.fn()

    render(
      <EtatVide
        titre="Aucun événement trouvé"
        message="Aucun résultat ne correspond à vos filtres."
        action={
          <button type="button" onClick={onAction}>
            Réinitialiser les filtres
          </button>
        }
      />,
    )

    expect(screen.getByText('Aucun événement trouvé')).toBeInTheDocument()
    await utilisateur.click(screen.getByRole('button', { name: 'Réinitialiser les filtres' }))
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('gère la pagination : boutons désactivés aux bornes et appel de onChangerPage', async () => {
    const utilisateur = userEvent.setup()
    const onChangerPage = vi.fn()

    render(
      <Pagination
        pageCourante={1}
        nombreTotalPages={3}
        totalElements={15}
        parPage={6}
        onChangerPage={onChangerPage}
      />,
    )

    expect(screen.getByText('Affichage de 1 à 6 sur 15 éléments')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page précédente' })).toBeDisabled()

    await utilisateur.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(onChangerPage).toHaveBeenCalledWith(2)

    await utilisateur.click(screen.getByRole('button', { name: 'Page suivante' }))
    expect(onChangerPage).toHaveBeenCalledWith(2)
  })

  it('rend EventDeskLogo en variante full et icon avec support de className', () => {
    const { container, rerender } = render(
      <EventDeskLogo variant="full" subtitle="Gestion & Support" className="ma-classe-logo" />,
    )

    expect(container.firstChild).toHaveClass('ma-classe-logo')
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.textContent).toContain('EventDesk')
    expect(screen.getByText('Gestion & Support')).toBeInTheDocument()

    rerender(<EventDeskLogo variant="icon" className="logo-icone" />)
    expect(container.firstChild).toHaveClass('logo-icone')
    expect(screen.getByRole('img', { name: 'EventDesk' })).toBeInTheDocument()
    expect(container.textContent).toBe('')
  })
})
