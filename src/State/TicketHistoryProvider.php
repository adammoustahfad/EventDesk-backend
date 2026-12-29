<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Repository\TicketHistoryRepository;
use App\Repository\TicketRepository;
use App\Service\TicketAccess;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** Historique d'un ticket, réservé à l'équipe du ticket. */
final class TicketHistoryProvider implements ProviderInterface
{
    public function __construct(
        private readonly TicketRepository $tickets,
        private readonly TicketHistoryRepository $histories,
        private readonly TicketAccess $access,
    ) {
    }

    public function provide(Operation $operation, array $uriVariables = [], array $context = []): array
    {
        $ticket = $this->tickets->find($uriVariables['id']);
        if (!$ticket || !$this->access->isStaff($ticket)) {
            throw new NotFoundHttpException('Ticket introuvable.');
        }

        return $this->histories->findBy(['ticket' => $ticket], ['createdAt' => 'ASC', 'id' => 'ASC']);
    }
}
