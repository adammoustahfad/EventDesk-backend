<?php

namespace App\DataFixtures;

use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;

class AppFixtures extends Fixture
{
    public function load(ObjectManager $manager): void
    {
        // Les fixtures réelles sont dans UserFixtures et EventFixtures
        // (elles dépendent les unes des autres via DependentFixtureInterface).
        $manager->flush();
    }
}
