<?php

namespace App\Entity;

use App\Repository\EventRepository;
use ApiPlatform\Doctrine\Orm\Filter\ExactFilter;
use ApiPlatform\Doctrine\Orm\Filter\PartialSearchFilter;
use ApiPlatform\Doctrine\Orm\Filter\SortFilter;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use ApiPlatform\Metadata\QueryParameter;
use App\State\EventArchiveProcessor;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Entité Événement.
 *
 * Règles métier (rappel) :
 *  - Pas de suppression définitive : on archive l'événement (archived = true).
 *  - Seul un organisateur (ou plus) peut créer un événement.
 *  - L'organisateur de l'événement (ou un admin) peut le modifier.
 *
 * API Platform : les groupes de sérialisation contrôlent ce qui est renvoyé :
 *  - "read"  : tout ce que l'on peut Lire.
 *  - "write" : ce que l'on peut CRÉER / MODIFIER (l'organisateur est envoyé
 *               sous forme d'IRI, ex. /api/users/3, et reconverti en entité).
 *
 * Pas d'opération DELETE exposée : on archive avec archived = true.
 */
#[ApiResource(
    shortName: 'Event',
    description: 'Événement. Pas de suppression : archivage via archived = true.',
    normalizationContext: ['groups' => ['read']],
    denormalizationContext: ['groups' => ['write']],
    operations: [
        new GetCollection(
            description: 'Liste des événements (paginée). Accès : tout utilisateur connecté.',
            security: "is_granted('ROLE_CLIENT')",
            securityMessage: 'Connexion requise.',
            paginationItemsPerPage: 20,
        ),
        new Get(
            description: 'Détail d\'un événement. Accès : tout utilisateur connecté.',
            security: "is_granted('ROLE_CLIENT')",
            securityMessage: 'Connexion requise.',
        ),
        new Post(
            description: 'Création d\'un événement. Accès : organisateur et administrateurs.',
            security: "is_granted('ROLE_ORGANISATEUR')",
            securityMessage: 'Création réservée aux organisateurs et administrateurs.',
        ),
        new Patch(
            description: 'Modification d\'un événement (partielle). Accès : ADMIN ou organisateur de l\'événement.',
            security: "is_granted('event:update', object)",
            securityMessage: 'Accès refusé : admin ou organisateur de l\'événement uniquement.',
        ),
        // Archivage (Phase 6) : Endpoint dédié réservé aux admins.
        // input/deserialize/validate coupés : aucune donnée n'est attendue.
        new Post(
            uriTemplate: '/events/{id}/archive',
            name: 'archive',
            status: 200,
            description: 'Archiver un événement. Accès : ADMIN uniquement.',
            security: "is_granted('event:archive', object)",
            securityMessage: 'Archivage réservé aux administrateurs.',
            read: true,
            deserialize: false,
            validate: false,
            processor: EventArchiveProcessor::class,
        ),
        // Désarchivage (Phase 6) : Endpoint dédié réservé aux admins.
        new Post(
            uriTemplate: '/events/{id}/unarchive',
            name: 'unarchive',
            status: 200,
            description: 'Désarchiver un événement. Accès : ADMIN uniquement.',
            security: "is_granted('event:archive', object)",
            securityMessage: 'Restauration réservée aux administrateurs.',
            read: true,
            deserialize: false,
            validate: false,
            processor: EventArchiveProcessor::class,
        ),
    ],
)]
#[ORM\Entity(repositoryClass: EventRepository::class)]
#[ORM\Table(name: '`event`')]
class Event
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['read'])]
    #[QueryParameter(key: 'order_id', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par identifiant.')]
    private ?int $id = null;

    #[ORM\Column(length: 120)]
    #[Assert\NotBlank(message: 'Le nom de l\'événement est requis.')]
    #[Assert\Length(min: 3, max: 120, minMessage: 'Le nom doit contenir au moins {{ limit }} caractères.', maxMessage: 'Le nom ne peut pas dépasser {{ limit }} caractères.')]
    #[Groups(['read', 'write'])]
    #[QueryParameter(key: 'name', filter: new PartialSearchFilter(), operations: [GetCollection::class], description: 'Filtre par nom (contient).')]
    #[QueryParameter(key: 'order_name', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par nom.')]
    private ?string $name = null;

    #[ORM\Column(type: 'text', nullable: true)]
    #[Assert\Length(max: 2000, maxMessage: 'La description ne peut pas dépasser {{ limit }} caractères.')]
    #[Groups(['read', 'write'])]
    private ?string $description = null;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank(message: 'L\'emplacement est requis.')]
    #[Groups(['read', 'write'])]
    private ?string $location = null;

    /** Date et heure de début de l'événement. */
    #[ORM\Column]
    #[Assert\NotBlank(message: 'La date de l\'événement est requise.')]
    #[Groups(['read', 'write'])]
    #[QueryParameter(key: 'date', filter: new ExactFilter(), operations: [GetCollection::class], description: 'Filtre par date exacte.')]
    #[QueryParameter(key: 'order_date', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par date.')]
    private ?\DateTimeImmutable $date = null;

    /** Capacité maximale de l'événement (0 = sans limite). */
    #[ORM\Column]
    #[Assert\GreaterThanEqual(value: 0, message: 'La capacité ne peut pas être négative.')]
    #[Groups(['read', 'write'])]
    private int $capacity = 0;

    /** Prix de la place (0 = gratuit). */
    #[ORM\Column]
    #[Assert\GreaterThanEqual(value: 0, message: 'Le prix ne peut pas être négatif.')]
    #[Groups(['read', 'write'])]
    private float $price = 0.0;

    /**
     * Événement archivé ou non. Un événement archivé n'est plus visible
     * comme "actif" côté front (mécanisme de "désactivation" à la place
     * d'une suppression).
     */
    #[ORM\Column]
    #[Groups(['read'])]
    #[QueryParameter(key: 'archived', filter: new ExactFilter(), operations: [GetCollection::class], description: 'Filtre par archivage (true/false).')]
    private bool $archived = false;

    #[ORM\ManyToOne(inversedBy: 'events')]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['read', 'write'])]
    private ?User $organizer = null;

    #[ORM\Column]
    #[Groups(['read'])]
    #[QueryParameter(key: 'order_createdAt', filter: new SortFilter(), operations: [GetCollection::class], description: 'Trier par date de création.')]
    private \DateTimeImmutable $createdAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;

        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $this->description = $description;

        return $this;
    }

    public function getLocation(): ?string
    {
        return $this->location;
    }

    public function setLocation(string $location): static
    {
        $this->location = $location;

        return $this;
    }

    public function getDate(): ?\DateTimeImmutable
    {
        return $this->date;
    }

    public function setDate(\DateTimeImmutable $date): static
    {
        $this->date = $date;

        return $this;
    }

    public function getCapacity(): int
    {
        return $this->capacity;
    }

    public function setCapacity(int $capacity): static
    {
        $this->capacity = $capacity;

        return $this;
    }

    public function getPrice(): float
    {
        return $this->price;
    }

    public function setPrice(float $price): static
    {
        $this->price = $price;

        return $this;
    }

    public function getOrganizer(): ?User
    {
        return $this->organizer;
    }

    public function setOrganizer(?User $organizer): static
    {
        $this->organizer = $organizer;

        return $this;
    }

    public function isArchived(): bool
    {
        return $this->archived;
    }

    public function setArchived(bool $archived): static
    {
        $this->archived = $archived;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
