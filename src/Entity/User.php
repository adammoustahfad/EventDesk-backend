<?php

namespace App\Entity;

use App\Repository\UserRepository;
use App\State\MeProvider;
use App\State\UserPasswordHasher;
use ApiPlatform\Doctrine\Orm\Filter\ExactFilter;
use ApiPlatform\Doctrine\Orm\Filter\PartialSearchFilter;
use ApiPlatform\Doctrine\Orm\Filter\SortFilter;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use ApiPlatform\Metadata\QueryParameter;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Entité Utilisateur.
 *
 * Règles métier (rappel) :
 *  - L'inscription se fait UNIQUEMENT par l'administrateur (pas d'inscription publique).
 *  - Pas de suppression définitive : on inactiver le compte (active = false).
 *  - Un utilisateur a UN SEUL rôle, parmi les 4 rôles autorisés.
 *
 * API Platform : l'attribut `#[ApiResource]` expose les opérations via le
 * préfixe /api. Les groupes de sérialisation contrôlent ce qui est renvoyé :
 *  - "read"    : tout ce que l'on peut Lire (ne contient PAS le mot de passe).
 *  - "write"   : ce que l'on peut CRÉER / MODIFIER (inclut plainPassword,
 *                champ transitaire non persisté : jamais sérialisé en lecture).
 *
 * Le mot de passe est haché par le State Processor (App\State\UserPasswordHasher),
 * exécuté AVANT la persistance ; il interdit aussi qu'un admin modifie son propre
 * compte (GET /api/me renvoie la fiche du compte connecté via App\State\MeProvider).
 */
#[ApiResource(
    shortName: 'User',
    description: 'Utilisateur. L\'inscription est réservée à l\'administrateur ; pas de suppression (désactivation seulement).',
    normalizationContext: ['groups' => ['read']],
    denormalizationContext: ['groups' => ['write']],
    operations: [
        // La liste des utilisateurs (paginée, 20 par page). Les filtres et le tri
        // sont déclarés sur les propriétés ci-dessous via les attributs #[QueryParameter].
        new GetCollection(
            description: 'Liste des utilisateurs (paginée). Accès : ADMIN uniquement.',
            security: "is_granted('ROLE_ADMIN')",
            securityMessage: 'Réservé aux administrateurs.',
            paginationItemsPerPage: 20,
        ),
        // Consulter un utilisateur : admin, ou le compte lui-même (pas les autres).
        // « user » = l'utilisateur connecté, « object » = l'entité demandée.
        new Get(
            description: 'Détail d\'un utilisateur. Accès : ADMIN ou le compte lui-même.',
            security: "is_granted('ROLE_ADMIN') or user == object",
            securityMessage: 'Accès refusé : admin ou propriétaire du compte uniquement.',
        ),
        // Création : admin uniquement (pas d'inscription publique).
        // Le State Processor hache plainPassword avant la persistance.
        new Post(
            description: 'Création d\'un utilisateur. Accès : ADMIN uniquement.',
            security: "is_granted('ROLE_ADMIN')",
            securityMessage: 'Création réservée aux administrateurs.',
            processor: UserPasswordHasher::class,
        ),
        // Modification : admin uniquement. L'admin ne peut pas modifier SON
        // propre compte (contrôle dans le State Processor).
        new Patch(
            description: 'Modification d\'un utilisateur (partielle). Accès : ADMIN, sauf sur son propre compte.',
            security: "is_granted('ROLE_ADMIN')",
            securityMessage: 'Modification réservée aux administrateurs.',
            processor: UserPasswordHasher::class,
        ),
        // GET /api/me : la fiche de l'utilisateur connecté (sans mot de passe).
        // Toute la ^/api exige un utilisateur authentifié (firewall + access_control),
        // donc ici "ROLE_CLIENT" (rôle de base de tous les comptes) suffit à laisser
        // passer le compte connecté ; MeProvider renvoie ensuite sa fiche.
        new Get(
            uriTemplate: 'me',
            description: 'Fiche de l\'utilisateur courant (compte connecté).',
            provider: MeProvider::class,
            security: "is_granted('ROLE_CLIENT')",
            securityMessage: 'Connexion requise.',
        ),
        // Pas d'opération DELETE exposée : on désactive avec active=false.
    ],
)]
#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: '`user`')]
#[UniqueEntity(fields: ['email'], message: 'Un utilisateur possède déjà cet e-mail.')]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    /**
     * Les 4 rôles de l'application (toujours avec le préfixe ROLE_).
     * Un compte n'en possède qu'un.
     */
    public const ROLE_CLIENT = 'ROLE_CLIENT';
    public const ROLE_TECHNICIEN = 'ROLE_TECHNICIEN';
    public const ROLE_ORGANISATEUR = 'ROLE_ORGANISATEUR';
    public const ROLE_ADMIN = 'ROLE_ADMIN';

    /** Liste des rôles acceptés (pour la contrainte de validation). */
    public const ALLOWED_ROLES = [
        self::ROLE_CLIENT,
        self::ROLE_TECHNICIEN,
        self::ROLE_ORGANISATEUR,
        self::ROLE_ADMIN,
    ];

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['read'])]
    #[QueryParameter(key: 'order_id', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par identifiant.')]
    private ?int $id = null;

    #[ORM\Column(length: 120)]
    #[Assert\NotBlank(message: 'Le nom est requis.')]
    #[Assert\Length(max: 120, maxMessage: 'Le nom ne peut pas dépasser {{ limit }} caractères.')]
    #[Groups(['read', 'write'])]
    #[QueryParameter(key: 'order_name', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par nom.')]
    private ?string $name = null;

    #[ORM\Column(length: 180, unique: true)]
    #[Assert\NotBlank(message: "L'e-mail est requis.")]
    #[Assert\Email(message: 'L\'e-mail doit être valide.')]
    #[Groups(['read', 'write'])]
    #[QueryParameter(key: 'email', filter: new PartialSearchFilter(), operations: [GetCollection::class], description: "Filtre par e-mail (contient).")]
    #[QueryParameter(key: 'order_email', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par e-mail.')]
    private ?string $email = null;

    /**
     * Mot de passe en clair, NON persisté.
     *
     * Il est reçu lors de l'écriture (création / changement de mot de passe),
     * puis hashé par le State Processor et stocké dans $password.
     * Il n'est jamais exposé en lecture (pas de getter public, jamais serialisé).
     */
    #[ORM\Transient]
    #[Groups(['write'])]
    private ?string $plainPassword = null;

    /** Mot de passe hashé. Jamais exposé en lecture via l'API (aucun groupe). */
    #[ORM\Column(length: 255)]
    private ?string $password = null;

    /**
     * Rôle unique (avec préfixe ROLE_). Un utilisateur ne peut avoir qu'un rôle.
     * La hiérarchie (cf. security.yaml) définit quels rôles héritent de quoi.
     */
    #[ORM\Column(length: 30, options: ['default' => 'ROLE_CLIENT'])]
    #[Assert\NotBlank(message: 'Le rôle est requis.')]
    #[Assert\Choice(choices: self::ALLOWED_ROLES, message: 'Rôle non autorisé.')]
    #[Groups(['read', 'write'])]
    #[QueryParameter(key: 'role', filter: new ExactFilter(), operations: [GetCollection::class], description: 'Filtre par rôle (valeur exacte, ex. ROLE_ADMIN).')]
    #[QueryParameter(key: 'order_role', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par rôle.')]
    private ?string $role = self::ROLE_CLIENT;

    /**
     * Compte actif ou non. Un compte inactif ne peut plus se connecter
     * (contrôlé par App\Security\UserChecker). C'est le mécanisme de "désactivation"
     * à la place d'une suppression.
     *
     * La propriété s'appelle `active` (et non `isActive`) : un getter nommé
     * `isActive()` ferait inférer une propriété fantôme `active` par le
     * composant PropertyInfo, en double de la vraie propriété, ce qui
     * cassait la sérialisation API. Le nom de colonne SQL reste `is_active`.
     */
    #[ORM\Column(name: 'is_active')]
    #[Groups(['read', 'write'])]
    private bool $active = true;

    #[ORM\Column]
    #[Groups(['read'])]
    #[QueryParameter(key: 'order_createdAt', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par date de création.')]
    private \DateTimeImmutable $createdAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->events = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    // ---- UserInterface : les informations exposées au système de sécurité ----

    public function getUserIdentifier(): string
    {
        return (string) $this->email;
    }

    /**
     * Renvoie la liste des rôles pour Symfony Security.
     * Comme un compte n'a qu'un seul rôle, c'est un tableau d'un seul élément.
     */
    public function getRoles(): array
    {
        $roles = array_filter([$this->role]);
        // Garantit toujours au moins un rôle (sinon l'utilisateur serait totalement bloqué).
        return $roles ?: [self::ROLE_CLIENT];
    }

    public function getPassword(): string
    {
        return (string) $this->password;
    }

    /**
     * Réduit les "identifiants" (le mot de passe) après authentification.
     * Le mot de passe hashé n'est pas conservé en mémoire après le login.
     */
    public function eraseCredentials(): void
    {
        $this->plainPassword = null;
    }

    // ---- Accès aux propriétés (utilisées par API Platform) ----

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;

        return $this;
    }

    public function getEmail(): ?string
    {
        return $this->email;
    }

    public function setEmail(string $email): static
    {
        $this->email = $email;

        return $this;
    }

    /**
     * Mot de passe en clair : setter uniquement côté API (le groupe "write").
     * Le State Processor (Phase 4) le lit via getPlainPassword() pour le hasher.
     * Attention : ce getter n'est JAMAIS dans un groupe de sérialisation, il est
     * donc invisible pour l'API — il sert uniquement au Processor.
     */
    public function setPlainPassword(string $plainPassword): static
    {
        $this->plainPassword = $plainPassword;

        return $this;
    }

    /** Accès au mot de passe en clair, réservé au State Processor. */
    public function getPlainPassword(): ?string
    {
        return $this->plainPassword;
    }

    /** Mot de passe hashé : utilisé par le State Processor pour stocker le hash. */
    public function setPassword(string $password): static
    {
        $this->password = $password;

        return $this;
    }

    public function getRole(): ?string
    {
        return $this->role;
    }

    public function setRole(string $role): static
    {
        $this->role = $role;

        return $this;
    }

    public function getActive(): bool
    {
        return $this->active;
    }

    public function setActive(bool $active): static
    {
        $this->active = $active;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /**
     * Événements organisés par cet utilisateur.
     * @var Collection<int, Event>
     */
    #[ORM\OneToMany(mappedBy: 'organizer', targetEntity: Event::class)]
    #[Groups(['read'])]
    private Collection $events;

    /**
     * @return Collection<int, Event>
     */
    public function getEvents(): Collection
    {
        return $this->events;
    }

    public function addEvent(Event $event): static
    {
        if (!$this->events->contains($event)) {
            $this->events->add($event);
            $event->setOrganizer($this);
        }

        return $this;
    }

    public function removeEvent(Event $event): static
    {
        if ($this->events->removeElement($event)) {
            // set the owning side to null (unless already changed)
            if ($event->getOrganizer() === $this) {
                $event->setOrganizer(null);
            }
        }

        return $this;
    }
}
