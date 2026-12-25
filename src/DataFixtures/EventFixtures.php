<?php

namespace App\DataFixtures;

use App\Entity\Event;
use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Common\DataFixtures\DependentFixtureInterface;
use Doctrine\Persistence\ObjectManager;

/**
 * Fixtures Événements (Phase 7).
 *
 * Crée 15 événements de démonstration répartis entre les 5 organisateurs
 * (3 par organisateur), dont 3 archivés. Idempotent : un événement existe
 * déjà (même nom + même organisateur) il est resynchronisé, pas dupliqué.
 */
class EventFixtures extends Fixture implements DependentFixtureInterface
{
    public function load(ObjectManager $manager): void
    {
        $events = [
            // [nom, description, lieu, date (ISO 8601), capacité, prix, organisateur (réf.), archivé]
            ['Festival des Lumières', 'Festival annuel de projections lumineuses et musique live.', 'Gare de Lyon, Paris', '2026-01-15T19:00:00+01:00', 500, 45.0, 'user.organisateur.1', false],
            ['TechConf 2026', 'Conférence sur les technologies émergentes (IA, cloud, sécurité).', 'Le Zénith, Lyon', '2026-03-05T09:30:00+01:00', 1200, 120.0, 'user.organisateur.1', false],
            ['Salon du Livre', 'Rencontres avec des auteurs et dédicaces.', 'Le Carré, Marseille', '2026-04-12T14:00:00+02:00', 300, 15.0, 'user.organisateur.2', false],
            ['Jazz in the Park', 'Concerts gratuits de jazz dans les parcs de la ville.', 'Parc de la Tête d\'Or, Lyon', '2026-06-20T18:00:00+02:00', 0, 0.0, 'user.organisateur.2', false],
            ['Marathon de Paris', 'Course populaire de 42 km, catégories 10/21/42 km.', 'Champ de Mars, Paris', '2026-04-19T08:00:00+02:00', 8000, 55.0, 'user.organisateur.3', false],
            ['Festival du Film', 'Projections en plein air, masterclasses et remises de prix.', 'Cinéma Le Grand, Nice', '2026-08-02T20:00:00+02:00', 400, 60.0, 'user.organisateur.3', false],
            ['WebDev Summit', 'Sommets développeurs : front-end, back-end et DevOps.', 'Hôtel Le Méridien, Toulouse', '2026-05-11T10:00:00+02:00', 600, 180.0, 'user.organisateur.4', false],
            ['Nuit du Rock', 'Concerts de rock sur 3 scènes, ouverture 18h, fin à 2h.', 'L\'Olympia, Paris', '2026-07-18T18:00:00+02:00', 1500, 90.0, 'user.organisateur.4', false],
            ['Expo Art Contemporain', 'Exposition d\'œuvres contemporaines d\'artistes locaux.', 'Centre Pompidou, Paris', '2026-09-05T11:00:00+02:00', 0, 25.0, 'user.organisateur.5', false],
            ['Festival du Goûter', 'Goûter géant et animations pour enfants.', 'Esplanade Charles-de-Gaulle, Lille', '2026-10-04T15:00:00+02:00', 0, 0.0, 'user.organisateur.5', false],
            ['Comedy Club Live', 'Soirée d\'humour sur scène, 4 humoristes, show à 21h.', 'Le Comœdia, Bordeaux', '2026-11-21T21:00:00+01:00', 250, 35.0, 'user.organisateur.1', false],
            ['Concert Classique', 'Concert de musique classique par l\'orchestre symphonique.', 'Salle Pleyel, Paris', '2026-12-10T19:30:00+01:00', 800, 75.0, 'user.organisateur.2', false],
            // 3 événements archivés (l\'historique du système de démo)
            ['Festival des Lumières 2025', 'Édition 2025, archivée après la clôture des billetteries.', 'Gare de Lyon, Paris', '2025-01-15T19:00:00+01:00', 500, 45.0, 'user.organisateur.1', true],
            ['TechConf 2025', 'Édition 2025, archivée (conférence terminée).', 'Le Zénith, Lyon', '2025-03-05T09:30:00+01:00', 1200, 120.0, 'user.organisateur.3', true],
            ['Marathon de Paris 2025', 'Édition 2025, archivée (course terminée).', 'Champ de Mars, Paris', '2025-04-19T08:00:00+02:00', 8000, 55.0, 'user.organisateur.5', true],
            ['Salon du Livre 2025', 'Édition 2025, archivée.', 'Le Carré, Marseille', '2025-04-12T14:00:00+02:00', 300, 15.0, 'user.organisateur.2', true],
        ];

        $eventRepo = $manager->getRepository(Event::class);
        $userRepo = $manager->getRepository(User::class);

        foreach ($events as [$name, $description, $location, $date, $capacity, $price, $orgRef, $archived]) {
            $organizer = $this->getReference($orgRef, User::class);

            // Idempotence : même nom + même organisateur => resynchronisation.
            $event = $eventRepo->findOneBy(['name' => $name, 'organizer' => $organizer]) ?? new Event();
            $event->setName($name);
            $event->setDescription($description);
            $event->setLocation($location);
            $event->setDate(new \DateTimeImmutable($date));
            $event->setCapacity($capacity);
            $event->setPrice($price);
            $event->setOrganizer($organizer);
            $event->setArchived($archived);
            $manager->persist($event);
        }

        $manager->flush();
    }

    /**
     * Dépend des utilisateurs (références user.*).
     */
    public function getDependencies(): array
    {
        return [UserFixtures::class];
    }
}
