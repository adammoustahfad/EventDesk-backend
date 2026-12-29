<?php

namespace App\Tests\Api;

use App\Tests\ApiTestCase;

/**
 * Tests du flux d'authentification JWT (POST /api/login_check).
 *
 * Le firewall « login » est stateless, utilise le json_login de Symfony
 * (chemin /api/login_check, clés email/password) et les handlers LexikJWT :
 *  - succès  → 200 {"jwt": "..."}
 *  - échec   → 401 (mauvaises identifiants, compte inactif…)
 *  - JSON invalide ou clé manquante → 400
 */
final class LoginTest extends ApiTestCase
{
    public function testValidAdminLoginReturnsJwsToken(): void
    {
        $result = $this->loginCredentials('admin@eventdesk.test', 'admin');

        $this->assertSame(200, $result['status']);
        $this->assertArrayHasKey('token', $result['payload'], 'Le handler Lexik renvoie le jeton sous la clé "token".');
        $this->assertNotEmpty($result['payload']['token']);
    }

    public function testInvalidPasswordIsRejectedWith401(): void
    {
        $result = $this->loginCredentials('admin@eventdesk.test', 'mauvais-mot-de-passe');

        $this->assertSame(401, $result['status']);
        $this->assertArrayNotHasKey('token', $result['payload']);
    }

    public function testUnknownEmailIsRejectedWith401(): void
    {
        $result = $this->loginCredentials('inconnu@eventdesk.test', 'admin');

        $this->assertSame(401, $result['status']);
        $this->assertArrayNotHasKey('token', $result['payload']);
    }

    /**
     * Un compte inactif (active = false) ne peut pas s'authentifier :
     * le UserChecker du firewall « login » lève DisabledException,
     * que le handler d'échec LexikJWT traduit en 401.
     */
    public function testInactiveAccountCannotLogin(): void
    {
        $result = $this->loginCredentials('t.inactive@eventdesk.test', 'technicien');

        $this->assertSame(401, $result['status']);
        $this->assertArrayNotHasKey('token', $result['payload']);
    }

    public function testMalformedJsonBodyIsRejectedWith400(): void
    {
        $response = $this->client->request('POST', '/api/login_check', [
            'body' => '{ceci-n-est-pas-du-json',
            'headers' => ['content-type' => ['application/json'], 'accept' => ['application/json']],
        ]);

        $this->assertSame(400, $response->getStatusCode());
    }

    public function testMissingPasswordKeyIsRejectedWith400(): void
    {
        $result = $this->client->request('POST', '/api/login_check', [
            'json' => ['email' => 'admin@eventdesk.test'],
            'headers' => ['content-type' => ['application/json'], 'accept' => ['application/json']],
        ]);

        $this->assertSame(400, $result->getStatusCode());
    }
}
