<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Comment;
use App\Repository\TicketRepository;
use App\Service\TicketAccess;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/** Ajoute un commentaire à un ticket. */
final class CommentCreateProcessor implements ProcessorInterface
{
    public function __construct(
        private readonly PersistProcessor $persistProcessor,
        private readonly TicketRepository $tickets,
        private readonly TicketAccess $access,
        private readonly Security $security,
    ) {
    }

    /**
     * @param Comment $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        $ticket = $this->tickets->find($uriVariables['id']);
        if (!$ticket || !$this->access->canView($ticket)) {
            throw new NotFoundHttpException('Ticket introuvable.');
        }

        if ('cloture' === $ticket->getStatus()) {
            throw new UnprocessableEntityHttpException('Ce ticket est clôturé.');
        }

        if ($data->getInternal() && !$this->access->isStaff($ticket)) {
            throw new AccessDeniedHttpException('Les notes internes sont réservées à l\'équipe.');
        }

        $data->setTicket($ticket);
        $data->setAuthor($this->security->getUser());

        return $this->persistProcessor->process($data, $operation, [], $context);
    }
}
