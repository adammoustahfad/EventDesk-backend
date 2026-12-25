<?php

namespace App\Tests;

use ApiPlatform\Test\ApiTestCase as BaseApiTestCase;
use ApiPlatform\Test\Client;
use RuntimeException;

/**
 * Base de tous les tests fonctionnels de l'API EventDesk.
 *
 *  - Le client est un client API Platform branché sur le kernel Symfony
 *    (environnement "test", base de données "eventdesk_test" prête avec
 *    les fixtures : 22 utilisateurs, 16 événements).
 *  - L'authentification est un vrai flux HTTP de login JWT
 *    (POST /api/login_check) : le token renvoyé est ensuite utilisé via
 *    l'option "auth_bearer" (header "Authorization: Bearer …").
 *
 * Les comptes disponibles sont définis par src/DataFixtures/UserFixtures.php :
 *  - admin        : admin@eventdesk.test     / « admin »
 *  - organisateur : o.laurent@eventdesk.test / « organisateur »
 *  - technicien   : t.dupont@eventdesk.test  / « technicien »
 *  - client       : client.un@eventdesk.test / « client »
 *  - inactif      : t.inactive@eventdesk.test/ « technicien » (compte désactivé)
 */
abstract class ApiTestCase extends BaseApiTestCase
{
    /** Comptes de test (profil => [email, mot de passe]). */
    private const PROFILES = [
        'admin' => ['admin@eventdesk.test', 'admin'],
        'organisateur' => ['o.laurent@eventdesk.test', 'organisateur'],
        'technicien' => ['t.dupont@eventdesk.test', 'technicien'],
        'client' => ['client.un@eventdesk.test', 'client'],
        'inactif' => ['t.inactive@eventdesk.test', 'technicien'],
    ];

    /** Client non authentifié (tests d'absence de JWT et de login). */
    protected Client $client;

    protected function setUp(): void
    {
        parent::setUp();

        $this->client = static::createClient();
    }

    /**
     * Exécute POST /api/login_check SANS assertion (chaque test décide du
     * statut qu'il attend) et renvoie le résultat brut.
     *
     * @return array{status: int, payload: array<string, mixed>}
     */
    protected function loginCredentials(string $email, string $password): array
    {
        $response = $this->client->request('POST', '/api/login_check', [
            'json' => ['email' => $email, 'password' => $password],
            'headers' => ['content-type' => ['application/json'], 'accept' => ['application/json']],
        ]);

        $payload = json_decode((string) $response->getContent(false), true);

        return [
            'status' => $response->getStatusCode(),
            'payload' => is_array($payload) ? $payload : [],
        ];
    }

    /**
     * Exécute POST /api/login_check SANS assertion et renvoie seulement le
     * token JWT (ou false si non-2xx ou clé « jwt » absente).
     */
    protected function jwtToken(string $email, string $password): string|false
    {
        $result = $this->loginCredentials($email, $password);
        if (200 !== $result['status'] || !isset($result['payload']['token'])) {
            return false;
        }

        return $result['payload']['token'];
    }

    /**
     * Obtenir le JWT du profil (exige que le login réussisse) et le renvoyer.
     * Le handler Lexik renvoie le jeton sous la clé « token ».
     */
    protected function token(string $profile): string
    {
        $credentials = self::PROFILES[$profile]
            ?? throw new RuntimeException(\sprintf('Profil de test inconnu : "%s".', $profile));

        $result = $this->loginCredentials(...$credentials);
        $this->assertSame(200, $result['status'], \sprintf('Le login du profil « %s » a échoué (HTTP %d).', $profile, $result['status']));
        $this->assertArrayHasKey('token', $result['payload'], \sprintf('Le login du profil « %s » doit renvoyer un jeton "token".', $profile));
        $this->assertIsString($result['payload']['token']);

        return $result['payload']['token'];
    }

    /**
     * Un client authentifié avec le JWT du profil donné.
     */
    protected function authenticatedClient(string $profile): Client
    {
        return static::createClient([], ['auth_bearer' => $this->token($profile)]);
    }

    /**
     * Un client authentifié avec le JWT de comptes arbitraires (fixture hors
     * liste PROFILES, ex. m.garcia), sans assertion (le test décide).
     */
    protected function authenticatedClientWith(string $email, string $password): Client
    {
        $jwt = $this->jwtToken($email, $password);
        if (false === $jwt) {
            $this->fail(\sprintf('Le login de %s a échoué : pas de jeton JWT récupérable.', $email));
        }

        return static::createClient([], ['auth_bearer' => $jwt]);
    }
}
