<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use App\Repository\CommentRepository;
use App\Repository\TicketRepository;
use App\Service\TicketAccess;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/** Liste les commentaires d'un ticket ; les notes internes sont réservées à l'équipe. */
final class TicketCommentsProvider implements ProviderInterface
{
    public function __construct(
        private readonly TicketRepository $tickets,
        private readonly CommentRepository $comments,
        private readonly TicketAccess $access,
    ) {
    }

    public function provide(Operation $operation, array $uriVariables = [], array $context = []): array
    {
        $ticket = $this->tickets->find($uriVariables['id']);
        if (!$ticket || !$this->access->canView($ticket)) {
            throw new NotFoundHttpException('Ticket introuvable.');
        }

        $criteria = ['ticket' => $ticket];
        if (!$this->access->isStaff($ticket)) {
            $criteria['internal'] = false;
        }

        return $this->comments->findBy($criteria, ['createdAt' => 'ASC', 'id' => 'ASC']);
    }
}
