<?php

namespace App\State;

use ApiPlatform\Doctrine\Common\State\PersistProcessor;
use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\User;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;

/**
 * State Processor : hash le mot de passe en clair AVANT de persister l'utilisateur.
 *
 * Pourquoi un Processor plutôt que de hasher dans l'entité ?
 *  - L'entité ne doit pas dépendre du hasher (séparation des responsabilités).
 *  - API Platform exécute ce Processor dans la chaîne d'écriture : il reçoit
 *    l'objet déjà dénormalisé (avec plainPassword rempli), on le hash, puis on
 *    délègue à PersistProcessor qui fait le persist + flush.
 *
 * On protège aussi contre l'auto-modification : un administrateur ne peut pas
 * modifier son propre compte (protection contre le verrouillage ou la
 * promotion de soi). Seul la modification d'UN AUTRE compte est autorisée.
 */
final class UserPasswordHasher implements ProcessorInterface
{
    public function __construct(
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly PersistProcessor $persistProcessor,
        private readonly TokenStorageInterface $tokenStorage,
    ) {
    }

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        // 1) Interdit à l'admin de toucher à son propre compte (PATCH sur soi-même).
        $this->assertNotSelfModification($data);

        // 2) Hash le mot de passe si un plainPassword a été fourni.
        if ($data instanceof User) {
            $plain = $data->getPlainPassword();
            if (null !== $plain && '' !== $plain) {
                $data->setPassword($this->passwordHasher->hashPassword($data, $plain));
            }
            // On purge le mot de passe en clair de la mémoire (jamais conservé).
            $data->eraseCredentials();
        }

        // 3) On délègue la persistance réelle (persist + flush + refresh).
        return $this->persistProcessor->process($data, $operation, $uriVariables, $context);
    }

    /**
     * Un administrateur ne peut pas modifier son propre compte via l'API.
     * (POST n'est jamais concerné : l'id est null à la création.)
     */
    private function assertNotSelfModification(User $user): void
    {
        $token = $this->tokenStorage->getToken();
        if (null === $token) {
            return;
        }

        $current = $token->getUser();
        if ($current instanceof User && null !== $user->getId() && $current->getId() === $user->getId()) {
            throw new AccessDeniedHttpException('Un administrateur ne peut pas modifier son propre compte.');
        }
    }
}
