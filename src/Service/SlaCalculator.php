<?php

namespace App\Service;

/** Échéance SLA selon la priorité. */
final class SlaCalculator
{
    public function calculerEcheance(string $priority, \DateTimeImmutable $createdAt): \DateTimeImmutable
    {
        $hours = match ($priority) {
            'critique' => 2,
            'haute' => 8,
            'moyenne' => 24,
            'basse' => 72,
            default => throw new \InvalidArgumentException('Priorité inconnue.'),
        };

        return $createdAt->modify("+{$hours} hours");
    }
}
