<?php

namespace App\Doctrine;

use ApiPlatform\Doctrine\Orm\Extension\QueryCollectionExtensionInterface;
use ApiPlatform\Doctrine\Orm\Extension\QueryItemExtensionInterface;
use ApiPlatform\Doctrine\Orm\Util\QueryNameGeneratorInterface;
use ApiPlatform\Metadata\Operation;
use App\Entity\Ticket;
use App\Entity\User;
use Doctrine\ORM\QueryBuilder;
use Symfony\Bundle\SecurityBundle\Security;

/**
 * Limite les tickets visibles :
 *  - admin : tous ;
 *  - organisateur : ceux de ses événements et les siens ;
 *  - technicien : ceux qui lui sont affectés et les siens ;
 *  - client : les siens.
 */
final class TicketAccessExtension implements QueryCollectionExtensionInterface, QueryItemExtensionInterface
{
    public function __construct(private readonly Security $security)
    {
    }

    public function applyToCollection(QueryBuilder $queryBuilder, QueryNameGeneratorInterface $queryNameGenerator, string $resourceClass, ?Operation $operation = null, array $context = []): void
    {
        $this->restrict($queryBuilder, $resourceClass);
    }

    public function applyToItem(QueryBuilder $queryBuilder, QueryNameGeneratorInterface $queryNameGenerator, string $resourceClass, array $identifiers, ?Operation $operation = null, array $context = []): void
    {
        $this->restrict($queryBuilder, $resourceClass);
    }

    private function restrict(QueryBuilder $queryBuilder, string $resourceClass): void
    {
        if (Ticket::class !== $resourceClass || $this->security->isGranted(User::ROLE_ADMIN)) {
            return;
        }

        $user = $this->security->getUser();
        if (!$user instanceof User) {
            $queryBuilder->andWhere('1 = 0');

            return;
        }

        $alias = $queryBuilder->getRootAliases()[0];
        $conditions = ["$alias.requester = :current_user"];

        if (User::ROLE_ORGANISATEUR === $user->getRole()) {
            $queryBuilder->leftJoin("$alias.event", 'access_event');
            $conditions[] = 'access_event.organizer = :current_user';
        } elseif (User::ROLE_TECHNICIEN === $user->getRole()) {
            $conditions[] = "$alias.technician = :current_user";
        }

        $queryBuilder
            ->andWhere(implode(' OR ', $conditions))
            ->setParameter('current_user', $user->getId());
    }
}
