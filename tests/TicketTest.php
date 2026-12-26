<?php

namespace App\Tests;

use App\Entity\Event;
use App\Entity\User;
use App\Service\SlaCalculator;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/** Tests de la partie tickets. Utilise une base SQLite temporaire : MySQL n'est pas touché. */
final class TicketTest extends WebTestCase
{
    private KernelBrowser $client;

    /** @var array<string, User> */
    private array $users = [];

    private int $eventId;

    protected function setUp(): void
    {
        $path = str_replace('\\', '/', dirname(__DIR__)).'/var/test_tickets.sqlite';
        @unlink($path);
        $_ENV['DATABASE_URL'] = $_SERVER['DATABASE_URL'] = 'sqlite:///'.$path;

        $this->client = static::createClient();
        $this->client->disableReboot();

        $em = static::getContainer()->get(EntityManagerInterface::class);
        (new SchemaTool($em))->createSchema($em->getMetadataFactory()->getAllMetadata());

        $roles = [
            'admin' => User::ROLE_ADMIN,
            'organisateur' => User::ROLE_ORGANISATEUR,
            'technicien' => User::ROLE_TECHNICIEN,
            'client' => User::ROLE_CLIENT,
            'autre' => User::ROLE_CLIENT,
        ];
        foreach ($roles as $name => $role) {
            $user = (new User())->setName($name)->setEmail($name.'@test.local')->setRole($role);
            $user->setPassword('inutile');
            $em->persist($user);
            $this->users[$name] = $user;
        }

        $event = (new Event())->setName('Salon')->setLocation('Casablanca')
            ->setDate(new \DateTimeImmutable('+1 day'))->setOrganizer($this->users['organisateur']);
        $em->persist($event);
        $em->flush();
        $this->eventId = $event->getId();
    }

    /** @return iterable<string, array{string, int}> */
    public static function delais(): iterable
    {
        yield 'critique' => ['critique', 2];
        yield 'haute' => ['haute', 8];
        yield 'moyenne' => ['moyenne', 24];
        yield 'basse' => ['basse', 72];
    }

    #[DataProvider('delais')]
    public function testDelaiSla(string $priority, int $heures): void
    {
        $debut = new \DateTimeImmutable('2026-01-01 08:00:00');
        $echeance = (new SlaCalculator())->calculerEcheance($priority, $debut);

        self::assertSame($heures * 3600, $echeance->getTimestamp() - $debut->getTimestamp());
    }

    public function testCreation(): void
    {
        $ticket = $this->creerTicket();

        self::assertSame('nouveau', $ticket['status']);
        self::assertMatchesRegularExpression('/^TCK-\d{4}-[0-9A-F]{6}$/', $ticket['reference']);
    }

    public function testClientNeVoitPasLeTicketDunAutre(): void
    {
        $id = $this->creerTicket()['id'];

        $this->appel('autre', 'GET', "/api/tickets/$id");
        self::assertResponseStatusCodeSame(404);
    }

    public function testSautDeStatutRefuse(): void
    {
        $id = $this->creerTicket()['id'];

        $this->appel('admin', 'POST', "/api/tickets/$id/transition", ['transition' => 'resoudre']);
        self::assertResponseStatusCodeSame(422);
    }

    public function testCycleCompletPuisTicketVerrouille(): void
    {
        $id = $this->creerTicket()['id'];

        $this->transition('organisateur', $id, 'qualifier');
        $this->appel('organisateur', 'POST', "/api/tickets/$id/assign", ['technician' => $this->users['technicien']->getId()]);
        self::assertResponseIsSuccessful();
        $this->transition('technicien', $id, 'prendre_en_charge');
        $this->transition('technicien', $id, 'resoudre');
        $this->transition('client', $id, 'cloturer');

        $this->appel('client', 'PATCH', "/api/tickets/$id", ['title' => 'Autre titre']);
        self::assertResponseStatusCodeSame(403);
    }

    public function testNotesInternesInvisiblesPourLeClient(): void
    {
        $id = $this->creerTicket()['id'];

        $this->appel('organisateur', 'POST', "/api/tickets/$id/comments", ['content' => 'secret', 'internal' => true]);
        self::assertResponseIsSuccessful();

        $liste = $this->appel('client', 'GET', "/api/tickets/$id/comments");
        self::assertResponseIsSuccessful();
        self::assertSame([], $liste['member']);

        $this->appel('client', 'POST', "/api/tickets/$id/comments", ['content' => 'x', 'internal' => true]);
        self::assertResponseStatusCodeSame(403);
    }

    public function testHistorique(): void
    {
        $id = $this->creerTicket()['id'];
        $this->transition('organisateur', $id, 'qualifier');

        $liste = $this->appel('organisateur', 'GET', "/api/tickets/$id/history");
        self::assertSame(['creation', 'modification'], array_column($liste['member'], 'action'));

        $this->appel('client', 'GET', "/api/tickets/$id/history");
        self::assertResponseStatusCodeSame(404);
    }

    private function creerTicket(): array
    {
        $ticket = $this->appel('client', 'POST', '/api/tickets', [
            'title' => 'Micro en panne',
            'description' => 'Salle A',
            'priority' => 'haute',
            'event' => '/api/events/'.$this->eventId,
        ]);
        self::assertResponseStatusCodeSame(201);

        return $ticket;
    }

    private function transition(string $who, int $id, string $transition): void
    {
        $this->appel($who, 'POST', "/api/tickets/$id/transition", ['transition' => $transition]);
        self::assertResponseIsSuccessful();
    }

    private function appel(string $who, string $method, string $url, ?array $body = null): array
    {
        $token = static::getContainer()->get(JWTTokenManagerInterface::class)->create($this->users[$who]);

        $this->client->request($method, $url, server: [
            'CONTENT_TYPE' => 'PATCH' === $method ? 'application/merge-patch+json' : 'application/ld+json',
            'HTTP_ACCEPT' => 'application/ld+json',
            'HTTP_AUTHORIZATION' => 'Bearer '.$token,
        ], content: null === $body ? null : json_encode($body));

        return json_decode((string) $this->client->getResponse()->getContent(), true) ?? [];
    }
}
