import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import HistoriqueTicket from '@/components/tickets/HistoriqueTicket'
import TiroirApercuTicket from '@/components/tickets/TiroirApercuTicket'
import { AuthContext } from '@/contexts/AuthContext'
import LangueProvider from '@/contexts/LangueProvider'
import ThemeProvider from '@/contexts/ThemeProvider'
import ToastProvider from '@/contexts/ToastProvider'
import PageDetailTicket from '@/pages/tickets/PageDetailTicket'
import ProtectedRoute from '@/routes/ProtectedRoute'
import { PRIORITES, ROLES, STATUTS_TICKET } from '@/utils/constantes'
import {
  ROLES_PAR_ROUTE,
  estEntreeHistoriqueInterne,
  peutConfigurerParametres,
  peutConsulterEvenement,
  peutConsulterEvenements,
  peutConsulterTicket,
  peutCreerTicket,
  peutGererUtilisateurs,
  peutModifierTicket,
} from '@/utils/permissions'

const CLIENT = { id: 1, nom: 'Karim Alaoui', email: 'karim.alaoui@exemple.test', role: ROLES.CLIENT }
const TECHNICIEN = {
  id: 2,
  nom: 'Yassine Idrissi',
  email: 'yassine.idrissi@exemple.test',
  role: ROLES.TECHNICIEN,
}
const ORGANISATEUR = {
  id: 3,
  nom: 'Salma Bennani',
  email: 'salma.bennani@exemple.test',
  role: ROLES.ORGANISATEUR,
}
const ADMIN = {
  id: 4,
  nom: 'Admin EventDesk',
  email: 'admin@exemple.test',
  role: ROLES.ADMINISTRATEUR,
}

function rendreAvecContexte(ui, utilisateur, initialEntries = ['/']) {
  const valeurAuth = {
    utilisateur,
    estConnecte: Boolean(utilisateur),
    chargementInitial: false,
    sessionExpiree: false,
    connexion: vi.fn(),
    deconnexion: vi.fn(),
    effacerAlerteExpiration: vi.fn(),
    mettreAJourUtilisateurConnecte: vi.fn(),
    changerRoleDemonstration: vi.fn(),
    simulerExpirationSession: vi.fn(),
  }

  return render(
    <ThemeProvider>
      <LangueProvider>
        <ToastProvider>
          <AuthContext.Provider value={valeurAuth}>
            <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </LangueProvider>
    </ThemeProvider>,
  )
}

describe('Sécurité RBAC stricte par rôle — permissions, routes et détails (Vitest)', () => {
  it('réserve strictement /utilisateurs et /parametres à ROLE_ADMIN et bloque /evenements au Technicien', () => {
    expect(peutGererUtilisateurs(ADMIN)).toBe(true)
    expect(peutGererUtilisateurs(ORGANISATEUR)).toBe(false)
    expect(peutGererUtilisateurs(TECHNICIEN)).toBe(false)
    expect(peutGererUtilisateurs(CLIENT)).toBe(false)

    expect(peutConfigurerParametres(ADMIN)).toBe(true)
    expect(peutConfigurerParametres(ORGANISATEUR)).toBe(false)
    expect(peutConfigurerParametres(TECHNICIEN)).toBe(false)
    expect(peutConfigurerParametres(CLIENT)).toBe(false)

    expect(peutConsulterEvenements(TECHNICIEN)).toBe(false)
    expect(peutConsulterEvenements(CLIENT)).toBe(true)
    expect(peutCreerTicket(TECHNICIEN)).toBe(false)
    expect(peutCreerTicket(CLIENT)).toBe(true)

    // Client ne consulte que les événements actifs (jamais les événements archivés).
    expect(peutConsulterEvenement(CLIENT, { id: 1, archive: false })).toBe(true)
    expect(peutConsulterEvenement(CLIENT, { id: 8, archive: true })).toBe(false)
    expect(peutConsulterEvenement(ORGANISATEUR, { id: 8, archive: true })).toBe(true)
    expect(peutConsulterEvenement(TECHNICIEN, { id: 1, archive: false })).toBe(false)
  })

  it('applique peutConsulterTicket et peutModifierTicket selon le propriétaire et le technicien affecté', () => {
    const ticketClient1Tech2 = {
      id: 101,
      demandeurId: 1,
      technicienId: 2,
      statut: STATUTS_TICKET.EN_COURS,
      archive: false,
    }
    const ticketAutreClient = {
      id: 103,
      demandeurId: 21,
      technicienId: 2,
      statut: STATUTS_TICKET.EN_COURS,
      archive: false,
    }
    const ticketAutreTech = {
      id: 102,
      demandeurId: 1,
      technicienId: 13,
      statut: STATUTS_TICKET.AFFECTE,
      archive: false,
    }
    const ticketNonAffecte = {
      id: 104,
      demandeurId: 1,
      technicienId: null,
      statut: STATUTS_TICKET.NOUVEAU,
      archive: false,
    }

    // Client : uniquement ses propres tickets actifs.
    expect(peutConsulterTicket(CLIENT, ticketClient1Tech2)).toBe(true)
    expect(peutConsulterTicket(CLIENT, ticketAutreClient)).toBe(false)
    expect(peutModifierTicket(CLIENT, ticketNonAffecte)).toBe(true)
    expect(peutModifierTicket(CLIENT, ticketClient1Tech2)).toBe(false)

    // Technicien : uniquement ses tickets affectés actifs.
    expect(peutConsulterTicket(TECHNICIEN, ticketClient1Tech2)).toBe(true)
    expect(peutConsulterTicket(TECHNICIEN, ticketAutreClient)).toBe(true)
    expect(peutConsulterTicket(TECHNICIEN, ticketAutreTech)).toBe(false)
    expect(peutConsulterTicket(TECHNICIEN, ticketNonAffecte)).toBe(false)
    expect(peutModifierTicket(TECHNICIEN, ticketClient1Tech2)).toBe(false)

    // Organisateur et Admin : accès complet.
    expect(peutConsulterTicket(ORGANISATEUR, ticketAutreClient)).toBe(true)
    expect(peutConsulterTicket(ADMIN, ticketAutreTech)).toBe(true)
  })

  it('redirige Organisateur, Technicien et Client vers /acces-refuse sur /utilisateurs et Technicien sur /evenements', () => {
    for (const utilisateurInterdit of [ORGANISATEUR, TECHNICIEN, CLIENT]) {
      const { unmount } = rendreAvecContexte(
        <Routes>
          <Route
            path="/utilisateurs"
            element={
              <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/utilisateurs']}>
                <div>Gestion des comptes</div>
              </ProtectedRoute>
            }
          />
          <Route path="/acces-refuse" element={<div>PAGE_ACCES_REFUSE</div>} />
        </Routes>,
        utilisateurInterdit,
        ['/utilisateurs'],
      )

      expect(screen.getByText('PAGE_ACCES_REFUSE')).toBeInTheDocument()
      expect(screen.queryByText('Gestion des comptes')).not.toBeInTheDocument()
      unmount()
    }

    // Technicien bloqué sur /evenements.
    rendreAvecContexte(
      <Routes>
        <Route
          path="/evenements"
          element={
            <ProtectedRoute rolesAutorises={ROLES_PAR_ROUTE['/evenements']}>
              <div>Liste des événements</div>
            </ProtectedRoute>
          }
        />
        <Route path="/acces-refuse" element={<div>PAGE_ACCES_REFUSE</div>} />
      </Routes>,
      TECHNICIEN,
      ['/evenements'],
    )
    expect(screen.getByText('PAGE_ACCES_REFUSE')).toBeInTheDocument()
  })

  it('bloque un Client qui tente un accès direct URL /tickets/103 (ticket d’un autre demandeur)', async () => {
    rendreAvecContexte(
      <Routes>
        <Route path="/tickets/:id" element={<PageDetailTicket />} />
        <Route path="/acces-refuse" element={<div>ACCES_REFUSE_TICKET</div>} />
      </Routes>,
      CLIENT,
      ['/tickets/103'],
    )

    await waitFor(() => {
      expect(screen.getByText('ACCES_REFUSE_TICKET')).toBeInTheDocument()
    })
  })

  it('bloque un Technicien qui tente un accès direct URL /tickets/102 (affecté à un autre technicien)', async () => {
    rendreAvecContexte(
      <Routes>
        <Route path="/tickets/:id" element={<PageDetailTicket />} />
        <Route path="/acces-refuse" element={<div>ACCES_REFUSE_TECH</div>} />
      </Routes>,
      TECHNICIEN,
      ['/tickets/102'],
    )

    await waitFor(() => {
      expect(screen.getByText('ACCES_REFUSE_TECH')).toBeInTheDocument()
    })
  })

  it('masque totalement les entrées de notes internes dans HistoriqueTicket pour un Client', () => {
    const historiqueMixte = [
      {
        id: 1,
        action: 'Création du ticket',
        details: 'Incident déclaré',
        auteurNom: 'Karim Alaoui',
        auteurRole: ROLES.CLIENT,
        date: '2026-12-20T10:00:00.000Z',
        estInterne: false,
      },
      {
        id: 2,
        action: 'Note interne ajoutée',
        details: 'Diagnostic confidentiel équipe',
        auteurNom: 'Yassine Idrissi',
        auteurRole: ROLES.TECHNICIEN,
        date: '2026-12-20T10:15:00.000Z',
        estInterne: true,
      },
      {
        id: 3,
        action: 'Suivi interne',
        details: 'Flag is_internal API',
        auteurNom: 'Salma Bennani',
        auteurRole: ROLES.ORGANISATEUR,
        date: '2026-12-20T10:20:00.000Z',
        is_internal: true,
      },
    ]

    expect(estEntreeHistoriqueInterne(historiqueMixte[1])).toBe(true)
    expect(estEntreeHistoriqueInterne(historiqueMixte[2])).toBe(true)
    expect(estEntreeHistoriqueInterne(historiqueMixte[0])).toBe(false)

    const { unmount } = rendreAvecContexte(
      <HistoriqueTicket historique={historiqueMixte} utilisateur={CLIENT} />,
      CLIENT,
    )
    expect(screen.getByText('Création du ticket')).toBeInTheDocument()
    expect(screen.queryByText('Note interne ajoutée')).not.toBeInTheDocument()
    expect(screen.queryByText('Diagnostic confidentiel équipe')).not.toBeInTheDocument()
    expect(screen.queryByText('Flag is_internal API')).not.toBeInTheDocument()
    unmount()

    // Même historique pour un Technicien : les notes internes restent visibles.
    rendreAvecContexte(
      <HistoriqueTicket historique={historiqueMixte} utilisateur={TECHNICIEN} />,
      TECHNICIEN,
    )
    expect(screen.getByText('Note interne ajoutée')).toBeInTheDocument()
    expect(screen.getByText('Diagnostic confidentiel équipe')).toBeInTheDocument()
  })

  it('refuse d’ouvrir TiroirApercuTicket pour un ticket hors périmètre du rôle courant', () => {
    const ticketAutreDemandeur = {
      id: 103,
      reference: 'TCK-2026-103',
      titre: 'Ticket privé d’un autre client',
      description: 'Contenu non autorisé',
      priorite: PRIORITES.HAUTE,
      statut: STATUTS_TICKET.EN_COURS,
      demandeurId: 21,
      demandeurNom: 'Lina Chraibi',
      technicienId: 2,
      technicienNom: 'Yassine Idrissi',
      evenementId: 3,
      evenementTitre: 'Hackathon',
      dateCreation: '2026-12-20T09:00:00.000Z',
      echeance: '2026-12-20T17:00:00.000Z',
      archive: false,
    }

    rendreAvecContexte(
      <TiroirApercuTicket
        ticket={ticketAutreDemandeur}
        utilisateur={CLIENT}
        onFermer={vi.fn()}
      />,
      CLIENT,
    )

    expect(screen.queryByText('Ticket privé d’un autre client')).not.toBeInTheDocument()
    expect(screen.queryByText('TCK-2026-103')).not.toBeInTheDocument()
  })
})
