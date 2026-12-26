<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Ticket;
use App\Entity\User;
use App\Repository\UserRepository;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\Workflow\WorkflowInterface;

/** Affecte un technicien. Corps attendu : {"technician": 5}. */
final class TicketAssignProcessor implements ProcessorInterface
{
    public function __construct(
        private readonly PersistProcessor $persistProcessor,
        private readonly UserRepository $userRepository,
        private readonly WorkflowInterface $ticketStateMachine,
    ) {
    }

    /**
     * @param Ticket $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        $body = json_decode($context['request']->getContent(), true);
        $id = is_array($body) ? ($body['technician'] ?? null) : null;
        $technician = is_int($id) ? $this->userRepository->find($id) : null;

        if (!$technician || User::ROLE_TECHNICIEN !== $technician->getRole() || !$technician->getActive()) {
            throw new UnprocessableEntityHttpException('Technicien introuvable.');
        }

        if (!$this->ticketStateMachine->can($data, 'affecter')) {
            throw new UnprocessableEntityHttpException('Le ticket doit être au statut "ouvert" pour être affecté.');
        }

        $data->setTechnician($technician);
        $this->ticketStateMachine->apply($data, 'affecter');

        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
