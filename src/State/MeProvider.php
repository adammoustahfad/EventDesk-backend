<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProviderInterface;
use Symfony\Component\HttpKernel\Exception\UnauthorizedHttpException;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;

/**
 * State Provider de l'opération GET /api/me.
 *
 * Il renvoie la fiche de l'utilisateur connecté (issue du JWT), normalisée
 * avec le groupe "read" : le mot de passe n'apparaîtra donc jamais dans la
 * réponse. C'est le moyen standard pour un front de savoir « qui suis-je ? ».
 */
final class MeProvider implements ProviderInterface
{
    public function __construct(
        private readonly TokenStorageInterface $tokenStorage,
    ) {
    }

    public function provide(Operation $operation, array $uriVariables = [], array $context = []): object|array|null
    {
        $token = $this->tokenStorage->getToken();

        if (null === $token || !$token->getUser()) {
            // L'opération /api/me exige déjà un compte authentifié (firewall + access_control,
            // plus l'expression de sécurité de l'opération). On garde une garde-fou défensive
            // qui renvoie un 401 explicite au cas où l'appel arriverait sans jeton.
            throw new UnauthorizedHttpException('', 'Compte non authentifié.', null, 401);
        }

        return $token->getUser();
    }
}
