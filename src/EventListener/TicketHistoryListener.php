<?php

namespace App\EventListener;

use App\Entity\Ticket;
use App\Entity\TicketHistory;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Attribute\AsDoctrineListener;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Event\OnFlushEventArgs;
use Doctrine\ORM\Events;
use Symfony\Bundle\SecurityBundle\Security;

/** Enregistre la création et les modifications des tickets (auteur, date, valeurs). */
#[AsDoctrineListener(event: Events::onFlush)]
final class TicketHistoryListener
{
    private const FIELDS = [
        'title' => 'titre',
        'description' => 'description',
        'priority' => 'priorité',
        'status' => 'statut',
        'technician' => 'technicien',
        'archived' => 'archivage',
    ];

    public function __construct(private readonly Security $security)
    {
    }

    public function onFlush(OnFlushEventArgs $args): void
    {
        $user = $this->security->getUser();
        if (!$user instanceof User) {
            return;
        }

        $em = $args->getObjectManager();
        $uow = $em->getUnitOfWork();

        foreach ($uow->getScheduledEntityInsertions() as $entity) {
            if ($entity instanceof Ticket) {
                $this->add($em, $entity, $user, 'creation', null);
            }
        }

        foreach ($uow->getScheduledEntityUpdates() as $entity) {
            if (!$entity instanceof Ticket) {
                continue;
            }

            $lines = [];
            foreach ($uow->getEntityChangeSet($entity) as $field => [$old, $new]) {
                if (isset(self::FIELDS[$field])) {
                    $lines[] = sprintf('%s : %s → %s', self::FIELDS[$field], $this->format($old), $this->format($new));
                }
            }

            if ($lines) {
                $this->add($em, $entity, $user, 'modification', implode("\n", $lines));
            }
        }
    }

    private function add(EntityManagerInterface $em, Ticket $ticket, User $user, string $action, ?string $details): void
    {
        $history = (new TicketHistory())
            ->setTicket($ticket)
            ->setAuthor($user)
            ->setAction($action)
            ->setDetails($details);

        $em->persist($history);
        $em->getUnitOfWork()->computeChangeSet($em->getClassMetadata(TicketHistory::class), $history);
    }

    private function format(mixed $value): string
    {
        return match (true) {
            null === $value => 'aucun',
            $value instanceof User => (string) $value->getName(),
            is_bool($value) => $value ? 'oui' : 'non',
            default => (string) $value,
        };
    }
}
