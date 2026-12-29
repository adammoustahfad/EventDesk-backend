<?php

namespace App\Tests\Api;

use App\Entity\Event;
use App\Entity\User;
use App\Tests\ApiTestCase;

/**
 * Tests des règles d'accès de l'API « events ».
 *
 * Règles métier vérifiées ici :
 *  - GET  /api/events            : tout compte connecté (anonyme → 401)
 *  - POST /api/events            : organisateur et admin (technicien/client → 403)
 *  - PATCH /api/events/{id}      : l'organisateur de l'événement ou un admin (EventVoter)
 *  - POST /api/events/{id}/archive   : ADMIN uniquement (EventVoter « event:archive »)
 *  - POST /api/events/{id}/unarchive : ADMIN uniquement
 */
final class EventApiTest extends ApiTestCase
{
    public function testUnauthenticatedEventCollectionIsRejectedWith401(): void
    {
        $response = $this->client->request('GET', '/api/events');

        $this->assertSame(401, $response->getStatusCode());
    }

    public function testAuthenticatedClientCanListEvents(): void
    {
        $client = $this->authenticatedClient('client');
        $iri = $this->findIriBy(Event::class, ['name' => 'Jazz in the Park']);
        $this->assertNotNull($iri);

        $response = $client->request('GET', '/api/events?name=Jazz%20in%20the%20Park');
        $this->assertSame(200, $response->getStatusCode());

        // « >= » et non « == » : d'autres tests du même lot créent des événements
        // dans la base de test, le total n'est donc que monotoniquement croissant.
        $body = json_decode((string) $response->getContent(false), true);
        $this->assertSame($iri, $body['hydra:member'][0]['@id']);
        $this->assertGreaterThanOrEqual(16, (int) $body['hydra:totalItems']);
    }

    public function testOrganizerCanCreateEvent(): void
    {
        $organizer = $this->authenticatedClient('organisateur');
        $organizerIri = $this->findIriBy(User::class, ['email' => 'o.laurent@eventdesk.test']);
        $this->assertNotNull($organizerIri);

        $name = 'Événement de Test '.uniqid();
        $response = $organizer->request('POST', '/api/events', [
            'json' => [
                'name' => $name,
                'description' => 'Événement créé par le test de bout en bout.',
                'location' => 'Lyon, France',
                'date' => '2027-05-14T18:00:00+00:00',
                'capacity' => 120,
                'price' => 25.5,
                'organizer' => $organizerIri,
            ],
        ]);

        $this->assertSame(201, $response->getStatusCode());
        $this->assertJsonContains([
            'name' => $name,
            'location' => 'Lyon, France',
            'organizer' => $organizerIri,
        ]);

        // Le flux retourne bien une entité persistée : l'identifiant est exposé
        // sous forme d'IRI (@id) dans le format JSON-LD.
        $body = json_decode((string) $response->getContent(false), true);
        $this->assertIsString($body['@id'] ?? null, 'Le nouvel événement doit recevoir un identifiant (@id).');
        $this->assertStringStartsWith('/api/events/', $body['@id']);
    }

    public function testTechnicianCannotCreateEvent(): void
    {
        $client = $this->authenticatedClient('technicien');
        $organizerIri = $this->findIriBy(User::class, ['email' => 'o.laurent@eventdesk.test']);

        $response = $client->request('POST', '/api/events', [
            'json' => [
                'name' => 'Événement Interdit',
                'location' => 'Lyon',
                'date' => '2027-05-14T18:00:00+00:00',
                'organizer' => $organizerIri,
            ],
        ]);

        $this->assertSame(403, $response->getStatusCode());
    }

    public function testClientCannotCreateEvent(): void
    {
        $client = $this->authenticatedClient('client');
        $organizerIri = $this->findIriBy(User::class, ['email' => 'o.laurent@eventdesk.test']);

        $response = $client->request('POST', '/api/events', [
            'json' => [
                'name' => 'Événement Interdit',
                'location' => 'Lyon',
                'date' => '2027-05-14T18:00:00+00:00',
                'organizer' => $organizerIri,
            ],
        ]);

        $this->assertSame(403, $response->getStatusCode());
    }

    public function testOrganizerCanPatchOwnEvent(): void
    {
        $iri = $this->findIriBy(Event::class, ['name' => 'Festival des Lumières']);
        $this->assertNotNull($iri, "L'événement « Festival des Lumières » (organisateur o.laurent) doit exister dans les fixtures.");

        $organizer = $this->authenticatedClient('organisateur');
        $response = $organizer->request('PATCH', $iri, ['json' => ['price' => 40.0]]);

        $this->assertSame(200, $response->getStatusCode());
        $this->assertJsonContains(['price' => 40.0]);
    }

    public function testOtherOrganizerCannotPatchEvent(): void
    {
        $iri = $this->findIriBy(Event::class, ['name' => 'Festival des Lumières']);
        $this->assertNotNull($iri);

        // m.garcia est organisateur, mais ce n'est pas LUI qui organise
        // « Festival des Lumières » (c'est o.laurent) : 403 (EventVoter
        // « event:update » compare l'organisateur de l'événement au connecteur).
        $result = $this->loginCredentials('m.garcia@eventdesk.test', 'organisateur');
        $this->assertSame(200, $result['status'], 'Le login de m.garcia (fixture organisateur) doit réussir.');

        $otherOrganizer = static::createClient([], ['auth_bearer' => $result['payload']['token']]);
        $response = $otherOrganizer->request('PATCH', $iri, [
            'json' => ['price' => 99.0],
            'headers' => ['content-type' => ['application/merge-patch+json']],
        ]);

        $this->assertSame(403, $response->getStatusCode(), 'Un organisateur étranger ne doit pas modifier un événement qu\'il n\'organise pas.');
    }

    public function testAdminCanArchiveEvent(): void
    {
        $name = 'Archivage Test '.uniqid();
        $organizer = $this->authenticatedClient('organisateur');
        $organizerIri = $this->findIriBy(User::class, ['email' => 'o.laurent@eventdesk.test']);

        $create = $organizer->request('POST', '/api/events', [
            'json' => [
                'name' => $name,
                'location' => 'Marseille',
                'date' => '2027-06-01T10:00:00+00:00',
                'organizer' => $organizerIri,
            ],
        ]);
        $this->assertSame(201, $create->getStatusCode());
        $iri = $this->findIriBy(Event::class, ['name' => $name]);
        $this->assertNotNull($iri);

        $admin = $this->authenticatedClient('admin');
        $archived = $admin->request('POST', sprintf('%s/archive', $iri));
        $this->assertSame(200, $archived->getStatusCode());
        $this->assertJsonContains(['archived' => true]);

        // On restaure l'état propre : désarchivage (admin uniquement).
        $restored = $admin->request('POST', sprintf('%s/unarchive', $iri));
        $this->assertSame(200, $restored->getStatusCode());
        $this->assertJsonContains(['archived' => false]);
    }

    public function testOrganizerCannotArchiveEvent(): void
    {
        $name = 'Archivage Interdit '.uniqid();
        $organizer = $this->authenticatedClient('organisateur');
        $organizerIri = $this->findIriBy(User::class, ['email' => 'o.laurent@eventdesk.test']);

        $create = $organizer->request('POST', '/api/events', [
            'json' => [
                'name' => $name,
                'location' => 'Marseille',
                'date' => '2027-06-01T10:00:00+00:00',
                'organizer' => $organizerIri,
            ],
        ]);
        $this->assertSame(201, $create->getStatusCode());
        $iri = $this->findIriBy(Event::class, ['name' => $name]);
        $this->assertNotNull($iri);

        $response = $organizer->request('POST', sprintf('%s/archive', $iri));
        $this->assertSame(403, $response->getStatusCode(), 'L\'archivage est réservé aux administrateurs, même pour son propre événement.');
    }
}
