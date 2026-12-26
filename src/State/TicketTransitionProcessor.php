<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\Ticket;
use App\Entity\User;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Symfony\Component\Workflow\WorkflowInterface;

/**
 * Change le statut d'un ticket. Corps attendu : {"transition": "qualifier"}.
 * L'affectation passe par /tickets/{id}/assign.
 */
final class TicketTransitionProcessor implements ProcessorInterface
{
    public function __construct(
        private readonly PersistProcessor $persistProcessor,
        private readonly Security $security,
        private readonly WorkflowInterface $ticketStateMachine,
    ) {
    }

    /**
     * @param Ticket $data
     */
    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        $body = json_decode($context['request']->getContent(), true);
        $transition = is_array($body) ? ($body['transition'] ?? null) : null;

        /** @var User $user */
        $user = $this->security->getUser();
        $isAdmin = $this->security->isGranted(User::ROLE_ADMIN);
        $isOrganizer = $data->getEvent()->getOrganizer() === $user;

        $allowed = match ($transition) {
            'qualifier' => $isAdmin || $isOrganizer,
            'prendre_en_charge', 'resoudre' => $isAdmin || $data->getTechnician() === $user,
            'cloturer' => $isAdmin || $data->getRequester() === $user,
            'rouvrir' => $isAdmin || $isOrganizer,
            default => throw new UnprocessableEntityHttpException('Transition inconnue.'),
        };

        if (!$allowed) {
            throw new AccessDeniedHttpException('Vous n\'avez pas le droit d\'effectuer cette action.');
        }

        if (!$this->ticketStateMachine->can($data, $transition)) {
            throw new UnprocessableEntityHttpException(sprintf('Action impossible pour un ticket au statut "%s".', $data->getStatus()));
        }

        $this->ticketStateMachine->apply($data, $transition);

        if ('resoudre' === $transition) {
            $data->setResolvedAt(new \DateTimeImmutable());
        } elseif ('rouvrir' === $transition) {
            $data->setResolvedAt(null);
            $data->setTechnician(null);
        }

        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }
}
