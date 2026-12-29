<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\GetCollection;
use ApiPlatform\Metadata\Link;
use ApiPlatform\Metadata\Post;
use App\Repository\CommentRepository;
use App\State\CommentCreateProcessor;
use App\State\TicketCommentsProvider;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Validator\Constraints as Assert;

#[ApiResource(
    normalizationContext: ['groups' => ['comment:read']],
    denormalizationContext: ['groups' => ['comment:create']],
    operations: [
        new GetCollection(
            uriTemplate: '/tickets/{id}/comments',
            uriVariables: ['id' => new Link(fromClass: Ticket::class, toProperty: 'ticket')],
            security: "is_granted('ROLE_CLIENT')",
            paginationEnabled: false,
            provider: TicketCommentsProvider::class,
        ),
        new Post(
            uriTemplate: '/tickets/{id}/comments',
            uriVariables: ['id' => new Link(fromClass: Ticket::class, toProperty: 'ticket')],
            security: "is_granted('ROLE_CLIENT')",
            read: false,
            processor: CommentCreateProcessor::class,
        ),
    ],
)]
#[ORM\Entity(repositoryClass: CommentRepository::class)]
#[ORM\Table(name: 'ticket_comment')]
class Comment
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['comment:read'])]
    private ?int $id = null;

    #[ORM\Column(type: 'text')]
    #[Assert\NotBlank(message: 'Le contenu est requis.')]
    #[Groups(['comment:read', 'comment:create'])]
    private ?string $content = null;

    #[ORM\Column]
    #[Groups(['comment:read', 'comment:create'])]
    private bool $internal = false;

    #[ORM\ManyToOne(targetEntity: Ticket::class)]
    #[ORM\JoinColumn(nullable: false)]
    private ?Ticket $ticket = null;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false)]
    #[Groups(['comment:read'])]
    private ?User $author = null;

    #[ORM\Column]
    #[Groups(['comment:read'])]
    private \DateTimeImmutable $createdAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getContent(): ?string
    {
        return $this->content;
    }

    public function setContent(string $content): static
    {
        $this->content = $content;

        return $this;
    }

    public function getInternal(): bool
    {
        return $this->internal;
    }

    public function setInternal(bool $internal): static
    {
        $this->internal = $internal;

        return $this;
    }

    public function getTicket(): ?Ticket
    {
        return $this->ticket;
    }

    public function setTicket(Ticket $ticket): static
    {
        $this->ticket = $ticket;

        return $this;
    }

    public function getAuthor(): ?User
    {
        return $this->author;
    }

    public function setAuthor(User $author): static
    {
        $this->author = $author;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
