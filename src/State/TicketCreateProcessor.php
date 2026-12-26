<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Ticket;
use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * Création d'un ticket : demandeur = utilisateur connecté, référence unique,
 * et refus si l'événement est archivé.
 */
final class TicketCreateProcessor implements ProcessorInterface
{
    public function __construct(
        private readonly PersistProcessor $persistProcessor,
        private readonly Security $security,
    ) {
    }

    /**
     * @param Ticket $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        if ($data->getEvent()->isArchived()) {
            throw new UnprocessableEntityHttpException('Impossible de créer un ticket pour un événement archivé.');
        }

        /** @var User $user */
        $user = $this->security->getUser();

        $data->setRequester($user);
        $data->setReference(sprintf('TCK-%s-%s', date('Y'), strtoupper(bin2hex(random_bytes(3)))));

        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
