<?php

namespace App\DataFixtures;

use App\Entity\Comment;
use App\Entity\Event;
use App\Entity\Ticket;
use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Common\DataFixtures\DependentFixtureInterface;
use Doctrine\Persistence\ObjectManager;

/** Tickets de démonstration, avec quelques commentaires. */
class TicketFixtures extends Fixture implements DependentFixtureInterface
{
    public function load(ObjectManager $manager): void
    {
        $tickets = [
            // [titre, description, priorité, statut, événement, client, technicien]
            ['Micro en panne', 'Aucun son sur le micro principal.', 'critique', 'nouveau', 'TechConf 2026', 1, null],
            ['Badge non reçu', 'Mon badge visiteur n\'est pas arrivé.', 'basse', 'ouvert', 'Salon du Livre', 2, null],
            ['Projecteur flou', 'L\'image de la salle B est floue.', 'haute', 'affecte', 'WebDev Summit', 3, 1],
            ['Wifi instable', 'La connexion coupe toutes les dix minutes.', 'haute', 'en_cours', 'TechConf 2026', 4, 2],
            ['Éclairage de scène', 'Un projecteur latéral reste éteint.', 'moyenne', 'resolu', 'Nuit du Rock', 5, 3],
            ['Accès parking', 'La barrière refuse mon billet.', 'moyenne', 'cloture', 'Jazz in the Park', 6, 1],
        ];

        $events = $manager->getRepository(Event::class);

        foreach ($tickets as $i => [$title, $description, $priority, $status, $eventName, $client, $tech]) {
            $event = $events->findOneBy(['name' => $eventName]);
            $requester = $this->getReference('user.client.'.$client, User::class);
            $technician = $tech ? $this->getReference('user.technicien.'.$tech, User::class) : null;

            $ticket = (new Ticket())
                ->setReference(sprintf('TCK-2026-DEMO%02d', $i + 1))
                ->setTitle($title)
                ->setDescription($description)
                ->setPriority($priority)
                ->setStatus($status)
                ->setEvent($event)
                ->setRequester($requester)
                ->setTechnician($technician);

            if (in_array($status, ['resolu', 'cloture'], true)) {
                $ticket->setResolvedAt(new \DateTimeImmutable());
            }
            $manager->persist($ticket);

            if ($technician) {
                $manager->persist((new Comment())->setTicket($ticket)->setAuthor($technician)
                    ->setContent('Je prends ce problème en charge.')->setInternal(false));
                $manager->persist((new Comment())->setTicket($ticket)->setAuthor($technician)
                    ->setContent('Note interne : prévoir du matériel de rechange.')->setInternal(true));
            }
        }

        $manager->flush();
    }

    public function getDependencies(): array
    {
        return [UserFixtures::class, EventFixtures::class];
    }
}
