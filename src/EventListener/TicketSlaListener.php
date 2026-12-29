<?php

namespace App\EventListener;

use App\Entity\Ticket;
use App\Service\SlaCalculator;
use Doctrine\Bundle\DoctrineBundle\Attribute\AsEntityListener;
use Doctrine\ORM\Event\PreUpdateEventArgs;
use Doctrine\ORM\Events;

/** Calcule l'échéance à la création et la recalcule si la priorité change. */
#[AsEntityListener(event: Events::prePersist, method: 'prePersist', entity: Ticket::class)]
#[AsEntityListener(event: Events::preUpdate, method: 'preUpdate', entity: Ticket::class)]
final class TicketSlaListener
{
    public function __construct(private readonly SlaCalculator $calculator)
    {
    }

    public function prePersist(Ticket $ticket): void
    {
        $this->update($ticket);
    }

    public function preUpdate(Ticket $ticket, PreUpdateEventArgs $event): void
    {
        if ($event->hasChangedField('priority')) {
            $this->update($ticket);
        }
    }

    private function update(Ticket $ticket): void
    {
        $ticket->setDueAt($this->calculator->calculerEcheance($ticket->getPriority(), $ticket->getCreatedAt()));
    }
}
