<?php

namespace App\Entity;

use ApiPlatform\Doctrine\Orm\Filter\ExactFilter;
use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use ApiPlatform\Metadata\QueryParameter;
use App\Repository\TicketRepository;
use App\State\TicketArchiveProcessor;
use App\State\TicketAssignProcessor;
use App\State\TicketCreateProcessor;
use App\State\TicketTransitionProcessor;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ApiResource(
    normalizationContext: ['groups' => ['ticket:read']],
    operations: [
        new GetCollection(
            security: "is_granted('ROLE_CLIENT')",
            paginationItemsPerPage: 20,
        ),
        new Get(security: "is_granted('ROLE_CLIENT')"),
        new Post(
            security: "is_granted('ROLE_CLIENT')",
            denormalizationContext: ['groups' => ['ticket:create']],
            processor: TicketCreateProcessor::class,
        ),
        new Patch(
            security: "is_granted('ROLE_ADMIN') or (object.getStatus() != 'cloture' and (object.getRequester() == user or object.getEvent().getOrganizer() == user))",
            denormalizationContext: ['groups' => ['ticket:update']],
        ),
        new Post(
            uriTemplate: '/tickets/{id}/archive',
            name: 'ticket_archive',
            status: 200,
            security: "is_granted('ROLE_ADMIN')",
            deserialize: false,
            validate: false,
            processor: TicketArchiveProcessor::class,
        ),
        new Post(
            uriTemplate: '/tickets/{id}/transition',
            name: 'ticket_transition',
            status: 200,
            security: "is_granted('ROLE_CLIENT')",
            deserialize: false,
            validate: false,
            processor: TicketTransitionProcessor::class,
        ),
        new Post(
            uriTemplate: '/tickets/{id}/assign',
            name: 'ticket_assign',
            status: 200,
            security: "is_granted('ROLE_ADMIN') or object.getEvent().getOrganizer() == user",
            deserialize: false,
            validate: false,
            processor: TicketAssignProcessor::class,
        ),
    ],
)]
#[ORM\Entity(repositoryClass: TicketRepository::class)]
#[ORM\Table(name: 'support_ticket')]
class Ticket
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['ticket:read'])]
    private ?int $id = null;

    public const PRIORITIES = ['basse', 'moyenne', 'haute', 'critique'];
    public const STATUSES = ['nouveau', 'ouvert', 'affecte', 'en_cours', 'resolu', 'cloture'];

    #[ORM\Column(length: 30, unique: true)]
    #[Groups(['ticket:read'])]
    private ?string $reference = null;

    #[ORM\Column(length: 150)]
    #[Assert\NotBlank(message: 'Le titre est requis.')]
    #[Assert\Length(min: 3, max: 150)]
    #[Groups(['ticket:read', 'ticket:create', 'ticket:update'])]
    private ?string $title = null;

    #[ORM\Column(type: 'text')]
    #[Assert\NotBlank(message: 'La description est requise.')]
    #[Groups(['ticket:read', 'ticket:create', 'ticket:update'])]
    private ?string $description = null;

    #[ORM\Column(length: 20)]
    #[Assert\Choice(choices: self::PRIORITIES, message: 'Priorité non autorisée.')]
    #[Groups(['ticket:read', 'ticket:create', 'ticket:update'])]
    private string $priority = 'moyenne';

    #[ORM\Column(length: 20)]
    #[Assert\Choice(choices: self::STATUSES, message: 'Statut non autorisé.')]
    #[Groups(['ticket:read'])]
    #[QueryParameter(key: 'status', filter: new ExactFilter(), operations: [GetCollection::class])]
    private string $status = 'nouveau';

    #[ORM\Column(nullable: true)]
    #[Groups(['ticket:read'])]
    private ?\DateTimeImmutable $dueAt = null;

    #[ORM\Column(nullable: true)]
    #[Groups(['ticket:read'])]
    private ?\DateTimeImmutable $resolvedAt = null;

    #[ORM\Column]
    #[Groups(['ticket:read'])]
    private bool $archived = false;

    #[ORM\ManyToOne(targetEntity: Event::class)]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['ticket:read', 'ticket:create'])]
    #[Assert\NotNull(message: 'L\'événement est requis.')]
    private ?Event $event = null;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['ticket:read'])]
    private ?User $requester = null;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: true)]
    #[Groups(['ticket:read'])]
    private ?User $technician = null;

    #[ORM\Column]
    #[Groups(['ticket:read'])]
    private \DateTimeImmutable $createdAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getReference(): ?string
    {
        return $this->reference;
    }

    public function setReference(string $reference): static
    {
        $this->reference = $reference;

        return $this;
    }

    public function getTitle(): ?string
    {
        return $this->title;
    }

    public function setTitle(string $title): static
    {
        $this->title = $title;

        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(string $description): static
    {
        $this->description = $description;

        return $this;
    }

    public function getPriority(): string
    {
        return $this->priority;
    }

    public function setPriority(string $priority): static
    {
        $this->priority = $priority;

        return $this;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function setStatus(string $status): static
    {
        $this->status = $status;

        return $this;
    }

    public function getDueAt(): ?\DateTimeImmutable
    {
        return $this->dueAt;
    }

    public function setDueAt(?\DateTimeImmutable $dueAt): static
    {
        $this->dueAt = $dueAt;

        return $this;
    }

    public function getResolvedAt(): ?\DateTimeImmutable
    {
        return $this->resolvedAt;
    }

    public function setResolvedAt(?\DateTimeImmutable $resolvedAt): static
    {
        $this->resolvedAt = $resolvedAt;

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

    public function getEvent(): ?Event
    {
        return $this->event;
    }

    public function setEvent(Event $event): static
    {
        $this->event = $event;

        return $this;
    }

    public function getRequester(): ?User
    {
        return $this->requester;
    }

    public function setRequester(User $requester): static
    {
        $this->requester = $requester;

        return $this;
    }

    public function getTechnician(): ?User
    {
        return $this->technician;
    }

    public function setTechnician(?User $technician): static
    {
        $this->technician = $technician;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /** Vrai si l'échéance est dépassée (ou l'a été avant la résolution). */
    #[Groups(['ticket:read'])]
    public function isOverdue(): bool
    {
        return null !== $this->dueAt && ($this->resolvedAt ?? new \DateTimeImmutable()) > $this->dueAt;
    }
}
