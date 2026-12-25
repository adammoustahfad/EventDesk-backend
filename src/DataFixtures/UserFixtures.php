<?php

namespace App\DataFixtures;

use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactoryInterface;

/**
 * Fixtures Utilisateurs (Phase 7).
 *
 * Crée des comptes de démonstration : 3 admins, 5 organisateurs, 10 clients.
 * Mots de passe (uniques par profil, à utiliser pour la démo) :
 *  - admins        : « admin »
 *  - organisateurs : « organisateur »
 *  - clients       : « client »
 *
 * Idempotent : un compte existant (même e-mail) n'est pas dupliqué,
 * seuls ses champs sont resynchronisés.
 *
 * Les références « user.{RÔLE}.n » sont utilisées par EventFixtures.
 */
class UserFixtures extends Fixture
{
    public function __construct(private readonly PasswordHasherFactoryInterface $passwordHasherFactory)
    {
    }

    public function load(ObjectManager $manager): void
    {
        $accounts = [
            // 3 admins — mot de passe « admin »
            [User::ROLE_ADMIN, 'admin', [
                ['admin@eventdesk.test', 'Administrateur Principal'],
                ['a.moreau@eventdesk.test', 'Aïcha Moreau'],
                ['j.dubois@eventdesk.test', 'Julien Dubois'],
            ]],
            // 5 organisateurs — mot de passe « organisateur »
            [User::ROLE_ORGANISATEUR, 'organisateur', [
                ['o.laurent@eventdesk.test', 'Olivier Laurent'],
                ['m.garcia@eventdesk.test', 'Marie Garcia'],
                ['s.petit@eventdesk.test', 'Sarah Petit'],
                ['l.rossignol@eventdesk.test', 'Lucas Rossignol'],
                ['c.kaddour@eventdesk.test', 'Cécile Kaddour'],
            ]],
            // 4 techniciens — mot de passe « technicien » (le dernier est inactif)
            [User::ROLE_TECHNICIEN, 'technicien', [
                ['t.dupont@eventdesk.test', 'Thomas Dupont'],
                ['e.leclerc@eventdesk.test', 'Élodie Leclerc'],
                ['a.nguyen@eventdesk.test', 'Arnaud Nguyen'],
                ['t.inactive@eventdesk.test', 'Technicien Inactif', false],
            ]],
            // 10 clients — mot de passe « client »
            [User::ROLE_CLIENT, 'client', [
                ['client.un@eventdesk.test', 'Client Un'],
                ['h.benali@eventdesk.test', 'Hugo Benali'],
                ['p.martinez@eventdesk.test', 'Paul Martinez'],
                ['n.sophie@eventdesk.test', 'Sophie Nguyen'],
                ['t.fernandez@eventdesk.test', 'Tom Fernandez'],
                ['r.cherif@eventdesk.test', 'Rania Cherif'],
                ['s.bouaziz@eventdesk.test', 'Yassine Bouaziz'],
                ['k.diallo@eventdesk.test', 'Awa Diallo'],
                ['f.haddad@eventdesk.test', 'Karim Haddad'],
                ['y.meziane@eventdesk.test', 'Lina Meziane'],
            ]],
        ];

        $repo = $manager->getRepository(User::class);

        foreach ($accounts as [$role, $plainPassword, $mailNames]) {
            $roleSlug = str_starts_with($role, 'ROLE_') ? substr($role, 5) : $role;

            foreach ($mailNames as $i => $account) {
                $email = $account[0];
                $name = $account[1];
                $active = $account[2] ?? true;
                // Idempotence : on retrouve le compte par e-mail (colonne unique).
                $user = $repo->findOneBy(['email' => $email]) ?? new User();
                $user->setName($name);
                $user->setEmail($email);
                $user->setRole($role);
                $user->setActive($active);
                $hasher = $this->passwordHasherFactory->getPasswordHasher(User::class);
                $user->setPassword($hasher->hash($plainPassword));
                $manager->persist($user);

                // Référence utilisée par EventFixtures : user.{slugRôle}.{n}
                $this->addReference(sprintf('user.%s.%d', strtolower($roleSlug), $i + 1), $user);
            }
        }

        $manager->flush();
    }
}
