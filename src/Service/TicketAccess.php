<?php

namespace App\Service;

use App\Entity\Ticket;
use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;

/** Droits de l'utilisateur connecté sur un ticket. */
final class TicketAccess
{
    public function __construct(private readonly Security $security)
    {
    }

    /** Équipe du ticket : admin, organisateur de l'événement ou technicien affecté. */
    public function isStaff(Ticket $ticket): bool
    {
        $user = $this->security->getUser();

        return $this->security->isGranted(User::ROLE_ADMIN)
            || $ticket->getEvent()->getOrganizer() === $user
            || $ticket->getTechnician() === $user;
    }

    public function canView(Ticket $ticket): bool
    {
        return $ticket->getRequester() === $this->security->getUser() || $this->isStaff($ticket);
    }
}
