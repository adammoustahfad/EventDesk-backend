<?php

namespace App\Security;

use App\Entity\User;
use Symfony\Component\Security\Core\Exception\DisabledException;
use Symfony\Component\Security\Core\User\UserCheckerInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Contrôleur de statut de compte.
 *
 * Symfony appelle ce checker à CHAQUE tentative de connexion (login).
 * On y bloque l'authentification d'un compte inactif (active = false),
 * ce qui correspond à notre règle "pas de suppression, juste de la désactivation".
 */
class UserChecker implements UserCheckerInterface
{
    /**
     * Vérifie que l'utilisateur est "permissible" (pas verrouillé, actif, etc.).
     *
     * @throws DisabledException (sous-classe d'AccountStatusException) si le compte
     *                          est désactivé et ne peut donc pas s'authentifier.
     */
    public function checkPreAuth(UserInterface $user): void
    {
        if ($user instanceof User && !$user->getActive()) {
            throw new DisabledException('Ce compte a été désactivé.');
        }
    }

    /**
     * Vérification post-authentification (ex. compte périmé).
     * Rien à faire ici pour l'instant.
     */
    public function checkPostAuth(UserInterface $user): void
    {
        // Intentionnellement vide.
    }
}
