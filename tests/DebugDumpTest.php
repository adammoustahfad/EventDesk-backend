<?php
namespace App\Tests;
use App\Entity\User;
final class DebugDumpTest extends ApiTestCase {
    public function testDump(): void {
        $admin = $this->authenticatedClient('admin');
        $r = $admin->request('GET', '/api/users?email=admin%40eventdesk.test');
        $body = json_decode($r->getContent(false), true);
        fwrite(STDERR, "USERS keys=".json_encode(array_keys($body))."\n");
        fwrite(STDERR, "member0@id=".($body['member'][0]['@id'] ?? 'NONE')." hydra.member0@id=".($body['hydra:member'][0]['@id'] ?? 'NONE')."\n");
        fwrite(STDERR, "totalItems=".($body['totalItems'] ?? 'NONE')." hydra.totalItems=".($body['hydra:totalItems'] ?? 'NONE')."\n");
        $this->assertTrue(true);
    }
}
