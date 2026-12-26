<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Ticket;

/** Archivage d'un ticket (il n'y a pas de suppression). */
final class TicketArchiveProcessor implements ProcessorInterface
{
    public function __construct(private readonly PersistProcessor $persistProcessor)
    {
    }

    /**
     * @param Ticket $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        $data->setArchived(true);

        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
