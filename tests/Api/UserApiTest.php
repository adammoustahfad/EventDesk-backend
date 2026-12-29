<?php

namespace App\Tests\Api;

use App\Entity\User;
use App\Tests\ApiTestCase;

/**
 * Tests des règles d'accès de l'API « users ».
 *
 * Règles métier vérifiées ici :
 *  - GET  /api/users       : ADMIN uniquement (les autres rôles → 403, anonyme → 401)
 *  - POST /api/users       : ADMIN uniquement
 *  - PATCH /api/users/{id} : ADMIN, sauf pour son propre compte (403 via UserPasswordHasher)
 *  - GET  /api/users/{id}  : ADMIN ou le compte lui-même
 *  - GET  /api/me          : la fiche du compte connecté (sans mot de passe)
 *  - Le mot de passe hashé n'est JAMAIS sérialisé en lecture.
 */
final class UserApiTest extends ApiTestCase
{
    public function testUnauthenticatedUserCollectionIsRejectedWith401(): void
    {
        $response = $this->client->request('GET', '/api/users');

        $this->assertSame(401, $response->getStatusCode());
    }

    public function testUserCollectionIsAdminOnly(): void
    {
        foreach (['organisateur', 'technicien', 'client'] as $profile) {
            $client = $this->authenticatedClient($profile);
            $response = $client->request('GET', '/api/users');

            $this->assertSame(403, $response->getStatusCode(), "Le profil « $profile » ne doit pas lister les utilisateurs.");
        }

        $admin = $this->authenticatedClient('admin');
        $iri = $this->findIriBy(User::class, ['email' => 'admin@eventdesk.test']);
        $this->assertNotNull($iri);

        $response = $admin->request('GET', '/api/users?email=admin%40eventdesk.test');
        $this->assertSame(200, $response->getStatusCode());

        // « >= » et non « == » : d'autres tests du même lot ajoutent des comptes
        // dans la base de test, le total n'est donc que monotoniquement croissant.
        $body = json_decode((string) $response->getContent(false), true);
        $this->assertSame($iri, $body['hydra:member'][0]['@id']);
        $this->assertGreaterThanOrEqual(22, (int) $body['hydra:totalItems']);
    }

    public function testAdminCanCreateUser(): void
    {
        $email = 'nouveau.'.uniqid().'@eventdesk.test';
        $client = $this->authenticatedClient('admin');

        $response = $client->request('POST', '/api/users', [
            'json' => [
                'name' => 'Utilisateur de Test',
                'email' => $email,
                'role' => 'ROLE_CLIENT',
                'active' => true,
                'plainPassword' => 'Secret123!',
            ],
        ]);

        $this->assertSame(201, $response->getStatusCode());
        $this->assertJsonContains(['email' => $email, 'role' => 'ROLE_CLIENT', 'active' => true]);
    }

    public function testNonAdminCannotCreateUser(): void
    {
        $client = $this->authenticatedClient('organisateur');
        $response = $client->request('POST', '/api/users', [
            'json' => [
                'name' => 'Piratage',
                'email' => 'pirate.'.uniqid().'@eventdesk.test',
                'role' => 'ROLE_CLIENT',
                'plainPassword' => 'Secret123!',
            ],
        ]);

        $this->assertSame(403, $response->getStatusCode());
    }

    public function testAdminCannotPatchOwnAccount(): void
    {
        $client = $this->authenticatedClient('admin');
        $me = $client->request('GET', '/api/me');
        $this->assertSame(200, $me->getStatusCode());

        $selfIri = $this->findIriBy(User::class, ['email' => 'admin@eventdesk.test']);
        $this->assertNotNull($selfIri, "L'IRI du compte admin doit exister, pour : $selfIri");

        $response = $client->request('PATCH', $selfIri, [
            'json' => ['active' => true],
            'headers' => ['content-type' => ['application/merge-patch+json']],
        ]);

        $this->assertSame(403, $response->getStatusCode(), 'Un admin ne doit pas pouvoir modifier son propre compte.');
    }

    public function testAdminCanPatchAnotherAccount(): void
    {
        $email = 'reactivable.'.uniqid().'@eventdesk.test';
        $admin = $this->authenticatedClient('admin');

        $create = $admin->request('POST', '/api/users', [
            'json' => ['name' => 'À Inactiver', 'email' => $email, 'role' => 'ROLE_CLIENT', 'active' => false, 'plainPassword' => 'Secret123!'],
        ]);
        $this->assertSame(201, $create->getStatusCode());
        $iri = $this->findIriBy(User::class, ['email' => $email]);
        $this->assertNotNull($iri);

        $patch = $admin->request('PATCH', $iri, [
            'json' => ['active' => true],
            'headers' => ['content-type' => ['application/merge-patch+json']],
        ]);
        $this->assertSame(200, $patch->getStatusCode());
        $this->assertJsonContains(['active' => true]);
    }

    public function testUserCanGetOwnAccount(): void
    {
        $iri = $this->findIriBy(User::class, ['email' => 'client.un@eventdesk.test']);
        $this->assertNotNull($iri);

        $client = $this->authenticatedClient('client');
        $response = $client->request('GET', $iri);

        $this->assertSame(200, $response->getStatusCode());
        $this->assertJsonContains(['email' => 'client.un@eventdesk.test']);
    }

    public function testUserCannotGetAnotherAccount(): void
    {
        $iri = $this->findIriBy(User::class, ['email' => 'admin@eventdesk.test']);
        $this->assertNotNull($iri);

        $client = $this->authenticatedClient('client');
        $response = $client->request('GET', $iri);

        $this->assertSame(403, $response->getStatusCode());
    }

    public function testMeEndpointReturnsOwnAccountWithoutPassword(): void
    {
        $client = $this->authenticatedClient('technicien');
        $response = $client->request('GET', '/api/me');

        $this->assertSame(200, $response->getStatusCode());
        $body = json_decode((string) $response->getContent(false), true);
        $this->assertSame('t.dupont@eventdesk.test', $body['email']);
        $this->assertArrayNotHasKey('password', $body, 'Le mot de passe hashé ne doit jamais apparaître en lecture.');
    }

    public function testMeEndpointIsUnauthenticatedWith401(): void
    {
        $response = $this->client->request('GET', '/api/me');

        $this->assertSame(401, $response->getStatusCode());
    }
}
