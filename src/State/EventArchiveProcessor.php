<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Event;
use ApiPlatform\Doctrine\Common\State\PersistProcessor;

/**
 * State processor pour l'archivage/restauration d'un événement (Phase 6).
 *
 * Ce processeur est branché sur les opérations POST /api/events/{id}/archive
 * et /api/events/{id}/unarchive. Il change l'état "archived" de l'entité
 * puis délègue la sauvegarde au PersistProcessor de Doctrine.
 */
final readonly class EventArchiveProcessor implements ProcessorInterface
{
    public function __construct(
        private PersistProcessor $persistProcessor
    ) {
    }

    /**
     * @param Event $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): Event
    {
        // On détermine l'action en fonction de l'URI Template défini dans l'entité
        if (str_ends_with($operation->getUriTemplate(), '/archive')) {
            $data->setArchived(true);
        } elseif (str_ends_with($operation->getUriTemplate(), '/unarchive')) {
            $data->setArchived(false);
        }

        // Sauvegarde via le processeur standard de Doctrine
        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
