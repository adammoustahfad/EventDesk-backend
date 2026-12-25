<?php

namespace App\Security;

use App\Entity\Event;
use App\Entity\User;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AuthorizationCheckerInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Voter d'autorisation pour l'entité Event (Phase 6).
 *
 * Le but : centraliser les règles métier dans une classe testable, plutôt que
 * d'éparpiller des expressions de sécurité dans chaque opération. Les
 * expressions `is_granted('event:...', object)` des opérations délèguent à
 * ce Voter (via l'AuthorizationChecker de Symfony, qui applique la hiérarchie
 * des rôles).
 *
 * Attributs gérés :
 *  - event:update  : modifier un événement existant. Autorisé pour un admin,
 *                   ou pour l'organisateur de cet événement (comparaison par
 *                   identifiant, pas par instance).
 *  - event:archive : archiver / restaurer un événement. ADMIN uniquement.
 *                   L'organisateur ne peut PAS toucher à cet état : c'est un
 *                   acte de gestion réservé à l'administration.
 *
 * La création (event:create) n'est PAS ici : c'est une simple règle de rôle
 * (organisateur ET admin, via la hiérarchie) déjà couverte par
 * is_granted('ROLE_ORGANISATEUR') sur l'opération POST.
 */
final class EventVoter extends Voter
{
    public const UPDATE = 'event:update';
    public const ARCHIVE = 'event:archive';

    public function __construct(private readonly AuthorizationCheckerInterface $authorizationChecker)
    {
    }

    /**
     * Le Voter n'est consulté que pour SES attributs.
     *  - event:archive : indépendant du sujet (contrôle de rôle seul), donc
     *    on l'accepte même sans objet (l'opération /archive n'a pas
     *    nécessairement d'entité résolue au moment de la décision).
     *  - event:update : nécessite l'entité Event (pour connaître son
     *    organisateur), donc on l'accepte uniquement si le sujet est un Event.
     */
    protected function supports(string $attribute, mixed $subject): bool
    {
        return match (true) {
            self::ARCHIVE === $attribute => true,
            self::UPDATE === $attribute => $subject instanceof Event,
            default => false,
        };
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        $user = $token->getUser();
        if (!$user instanceof User) {
            return false;
        }

        return match ($attribute) {
            self::UPDATE => $this->isManager() || $this->isOrganizerOf($subject, $user),
            self::ARCHIVE => $this->isManager(),
            default => false,
        };
    }

    /**
     * Un admin (ou un rôle qui hérite d'admin par la hiérarchie) peut
     * archiver / modifier n'importe quel événement.
     */
    private function isManager(): bool
    {
        return $this->authorizationChecker->isGranted(User::ROLE_ADMIN);
    }

    /** L'utilisateur courant est-il l'organisateur de cet événement ? */
    private function isOrganizerOf(Event $event, ?User $user): bool
    {
        return $user instanceof User
            && null !== $event->getOrganizer()
            && $user->getId() === $event->getOrganizer()->getId();
    }
}
