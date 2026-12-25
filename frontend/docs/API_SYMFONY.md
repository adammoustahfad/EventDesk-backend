# Contrat d'intégration API Symfony — EventDesk

Ce document recense l'ensemble des endpoints REST, paramètres de requête, champs JSON, codes métier et configurations attendus par le frontend React lors de la connexion au backend **Symfony 7 + API Platform + Doctrine ORM + LexikJWTAuthenticationBundle + Mercure**.

> **Important :** tant que `VITE_USE_MOCK_API=true` dans `frontend/.env`, aucun appel réseau n'est émis et les services utilisent les modules isolés de `src/services/mock/`. Pour connecter Symfony, passer `VITE_USE_MOCK_API=false` et renseigner `VITE_API_URL` (et optionnellement `VITE_MERCURE_URL`).

---

## 1. Configuration globale

- **URL de base** : `VITE_API_URL` (ex. `http://localhost:8000/api`, sans slash final)
- **En-têtes par défaut** (`src/services/api.js`) :
  - `Content-Type: application/json`
  - `Accept: application/ld+json, application/json`
  - `Authorization: Bearer <JWT>` (ajouté automatiquement sur les routes protégées hors `/login_check`, `/mot-de-passe-oublie`, `/reinitialisation-mot-de-passe`)
- **Format de collections accepté** (`src/services/apiHelpers.js` → `extraireCollectionApi`) : tableau JSON direct `[...]`, API Platform 3 (`hydra:member`), API Platform 4 (`member`), ou `{ data: [...] }`.
- **Format d'erreurs lu** (`extraireMessageErreurApi`) : `hydra:description`, `detail` ou `message` (sinon message de repli selon le code HTTP `401`, `403`, `404`, `422`, `500+`).
- **CORS côté Symfony (`NelmioCorsBundle`)** : autoriser l'origine du frontend (ex. `http://localhost:5173`), les méthodes `GET, POST, PUT, PATCH, OPTIONS`, l'en-tête `Authorization`, ainsi que `allow_credentials: true` pour le cookie Mercure (`mercureAuthorization`) et une éventuelle migration JWT en cookie `HttpOnly`.

### Passage recommandé aux cookies `HttpOnly`
La logique de stockage du JWT est isolée dans `src/utils/gestionJeton.js`. Si le backend choisit de transmettre le JWT par cookie `HttpOnly` sécurisé (`SameSite=Lax` ou `None; Secure`) :
1. Activer `withCredentials: true` dans `src/services/api.js`.
2. Retirer l'ajout manuel de l'en-tête `Authorization: Bearer ...` et le stockage JS du jeton.
3. Ajouter un endpoint `POST /logout` côté Symfony pour effacer le cookie à la déconnexion.

---

## 2. Codes métier invariants (`src/utils/constantes.js`)

> **Multilingue FR / EN / AR :** la traduction de l'interface est exclusivement gérée côté frontend (`src/i18n/`). **L'API Symfony doit toujours échanger les codes techniques invariants ci-dessous**, jamais des libellés traduits.

| Domaine | Codes attendus |
|---|---|
| **Rôles** | `ROLE_CLIENT`, `ROLE_TECHNICIEN`, `ROLE_ORGANISATEUR`, `ROLE_ADMIN` |
| **Statuts ticket** | `NOUVEAU`, `OUVERT`, `AFFECTE`, `EN_COURS`, `RESOLU`, `CLOTURE` |
| **Priorités** | `CRITIQUE` (2 h), `HAUTE` (8 h), `MOYENNE` (24 h), `BASSE` (72 h) |
| **Types notification** | `ALERTE_SLA`, `TICKET_AFFECTE`, `STATUT_CHANGE`, `TICKET_CREE`, `COMMENTAIRE` |

---

## 3. Endpoints attendus par service

### A. Authentification (`src/services/authService.js`)

| Méthode & Route | Statut | Corps envoyé / Réponse attendue |
|---|---|---|
| `POST /login_check` | Standard LexikJWT | Envoi `{ email, password }` → Réponse `{ token, user? }` |
| `GET /me` | À exposer | Retourne `{ id, nom, email, roles, telephone?, departement? }` (`role` ou `roles[]` acceptés ; `telephone` et `departement` conservés par `normaliserUtilisateur`) |
| `POST /mot-de-passe-oublie` | **Hypothétique** (non fourni par LexikJWT) | Envoi `{ email }` → Réponse `{ message }` |
| `POST /reinitialisation-mot-de-passe` | **Hypothétique** | Envoi `{ token, password }` → Réponse `{ message }` |

> **Règle métier EventDesk (§3.1 — Gouvernance des inscriptions) :**
> Aucun endpoint public d'auto-inscription (`POST /register`) ne doit être exposé. **Seul `ROLE_ADMIN`** est habilité à créer des comptes utilisateurs et attribuer les rôles via `POST /utilisateurs` (hachage obligatoire par `UserPasswordHasherInterface`, unicité d'e-mail en `409 Conflict` / `422 Unprocessable Entity`).

> Aucun rafraîchissement automatique de JWT n'est supposé : une réponse `401` sur une route protégée nettoie la session et émet `eventdesk:session-expiree` sans boucle de redirection.

---

### B. Tableau de bord analytique (`src/services/dashboardService.js`)

| Méthode & Route | Statut | Accès backend attendu |
|---|---|---|
| `GET /dashboard?periode=7j\|30j\|90j[&evenementId={id}]` | À exposer | Tous les rôles authentifiés (filtré selon le rôle du JWT) |

**Paramètres de requête :**
- `periode` *(obligatoire, défaut `30j`)* : `7j` | `30j` | `90j`.
- `evenementId` *(optionnel)* : entier positif d'un événement spécifique ; omis lorsque l'utilisateur sélectionne « Tous les événements » ou pour `ROLE_TECHNICIEN`.

**Structure JSON attendue (`normaliserReponseDashboard`) :**
```json
{
  "periode": "30j",
  "evenementId": null,
  "indicateurs": {
    "totalTickets": 48,
    "nouveaux": 4,
    "ouverts": 5,
    "affectes": 6,
    "enCours": 8,
    "resolus": 11,
    "clotures": 14,
    "enRetard": 4,
    "tauxRespectSla": 92,
    "mttrMinutes": 210,
    "evenementsActifs": 6,
    "utilisateursActifs": 42
  },
  "periodePrecedente": {
    "totalTickets": 44,
    "enCoursTraitement": 22,
    "affectesActifs": 13,
    "resolusEtClotures": 22,
    "resolus": 10,
    "enRetard": 5,
    "tauxRespectSla": 90,
    "mttrMinutes": 229
  },
  "parStatut": {
    "NOUVEAU": 4,
    "OUVERT": 5,
    "AFFECTE": 6,
    "EN_COURS": 8,
    "RESOLU": 11,
    "CLOTURE": 14
  },
  "parPriorite": [
    { "priorite": "CRITIQUE", "total": 7 },
    { "priorite": "HAUTE", "total": 13 },
    { "priorite": "MOYENNE", "total": 18 },
    { "priorite": "BASSE", "total": 10 }
  ],
  "evolution": [
    { "libelle": "Sem. 1", "crees": 34, "resolus": 30 }
  ],
  "slaParPriorite": [
    { "priorite": "CRITIQUE", "respectes": 82, "horsDelai": 18 }
  ],
  "chargeTechniciens": [
    { "nom": "Yassine Idrissi", "affectes": 4, "enCours": 5, "enRetard": 1 }
  ],
  "ticketsRecents": [
    {
      "id": 101,
      "reference": "TCK-2026-101",
      "titre": "Panne vidéoprojecteur",
      "evenementId": 1,
      "evenement": "Forum Ingénierie 3IIR",
      "priorite": "CRITIQUE",
      "statut": "EN_COURS",
      "technicien": "Yassine Idrissi",
      "demandeur": "Karim Alaoui",
      "slaLibelle": "45 min restantes",
      "enRetard": false
    }
  ]
}
```
> Les champs `mttrMinutes` (temps moyen de résolution en minutes, `null` si indisponible) et `periodePrecedente` (`null` si non calculé) sont optionnels : le frontend dégrade proprement l'affichage s'ils sont absents.

---

### C. Événements (`src/services/eventService.js`)

| Méthode & Route | Accès backend attendu | Corps envoyé / Champs normalisés en réponse |
|---|---|---|
| `GET /evenements` | `ROLE_CLIENT`, `ROLE_ORGANISATEUR`, `ROLE_ADMIN` (**`403` pour `ROLE_TECHNICIEN`**) | Collection d'événements *(pour `ROLE_CLIENT` : uniquement événements actifs ; jamais appelé pour un technicien)* |
| `GET /evenements/{id}` | `ROLE_CLIENT` (actifs uniquement), `ROLE_ORGANISATEUR`, `ROLE_ADMIN` (**`403` pour `ROLE_TECHNICIEN`** ou archivé en tant que `ROLE_CLIENT`) | Détail complet + `ticketsAssocies` (filtrés par rôle) |
| `POST /evenements` | `ROLE_ORGANISATEUR`, `ROLE_ADMIN` | Envoi `{ titre, description, date_debut, date_fin, lieu }` (dates ISO 8601) |
| `PATCH /evenements/{id}` | `ROLE_ORGANISATEUR`, `ROLE_ADMIN` | Envoi `{ titre, description, date_debut, date_fin, lieu }` |
| `PATCH /evenements/{id}/archiver` | `ROLE_ORGANISATEUR`, `ROLE_ADMIN` | Archivage logique uniquement (**jamais de `DELETE` physique**) |

**Champs acceptés en réponse (`normaliserEvenement`) :** `id`, `titre`, `description`, `dateDebut` / `date_debut`, `dateFin` / `date_fin`, `lieu`, `organisateurId` / `organisateur_id` / `organisateur.id`, `organisateurNom` / `organisateur.nom`, `archive` / `is_archived`, `nombreTickets`, `ticketsOuverts`, `ticketsAssocies` / `tickets`.

---

### D. Tickets, Workflow, Commentaires et Historique (`src/services/ticketService.js`)

| Méthode & Route | Accès backend attendu | Description & Corps |
|---|---|---|
| `GET /tickets` | Tous (filtré par rôle) | Client : ses tickets ; Technicien : ses tickets affectés ; Organisateur/Admin : tous |
| `GET /tickets/{id}` | Voter `TICKET_VIEW` (**`403`** si hors périmètre) | Client : uniquement ses tickets actifs ; Technicien : uniquement ses tickets affectés actifs ; Organisateur/Admin : tous |
| `POST /tickets` | `ROLE_CLIENT`, `ROLE_ORGANISATEUR`, `ROLE_ADMIN` (**`403`** pour `ROLE_TECHNICIEN`) | Création sur un événement **actif** : `{ titre, description, priorite, event_id }` |
| `PATCH /tickets/{id}` | Voter `TICKET_EDIT` (si non `CLOTURE` ni archivé) | Modification : `{ titre, description, priorite, event_id }` (Client : uniquement ses tickets `NOUVEAU`/`OUVERT`) |
| `PATCH /tickets/{id}/affecter` | **`ROLE_ORGANISATEUR`, `ROLE_ADMIN` uniquement** | Envoi `{ technicien_id }` |
| `PATCH /tickets/{id}/statut` | Validé par **Symfony Workflow** + Voter `TICKET_TRANSITION` | Envoi `{ statut, motif? }` (Technicien : `AFFECTE → EN_COURS → RESOLU` sur ses tickets ; Client : `RESOLU → CLOTURE` sur ses tickets ; **réouverture `CLOTURE → OUVERT` exclusivement `ROLE_ORGANISATEUR`**) |
| `PATCH /tickets/{id}/archiver` | `ROLE_ORGANISATEUR`, `ROLE_ADMIN` | Archivage logique (**pas de `DELETE`**) |
| `GET /tickets/{id}/commentaires` | Voter `TICKET_VIEW` (**`403`** si hors périmètre) | **Symfony doit exclure `is_internal = true` pour `ROLE_CLIENT`** |
| `POST /tickets/{id}/commentaires` | Voter `TICKET_COMMENT` (si non `CLOTURE`) | Envoi `{ contenu, is_internal }` (`is_internal` **forcé à `false`** côté serveur pour `ROLE_CLIENT`) |
| `GET /tickets/{id}/historique` | Voter `TICKET_VIEW` (**`403`** si hors périmètre) | Journal des actions (`id`, `action`, `details`, `ancienne_valeur`, `nouvelle_valeur`, `auteur`, `is_internal`, `date`) — **exclure toute trace de note interne pour `ROLE_CLIENT`** |

> **Actions groupées (Bulk actions) :** la sélection multiple dans `/tickets` réutilise directement les routes unitaires `PATCH /tickets/{id}/statut` et `PATCH /tickets/{id}/affecter` ; aucun endpoint spécifique de traitement par lot n'est requis côté Symfony.

**Champs acceptés en réponse (`normaliserTicket`, `normaliserCommentaire`, `normaliserEntreeHistorique`) :**
- Ticket : `id`, `reference`, `titre`, `description`, `priorite`, `statut`, `dateCreation` / `date_creation` / `createdAt`, `echeance`, `dateResolution` / `date_resolution`, `evenementId` / `event_id` / `evenement.id`, `evenementTitre` / `evenement.titre`, `demandeurId` / `demandeur_id` / `demandeur.id`, `demandeurNom` / `demandeur.nom`, `technicienId` / `technicien_id` / `technicien.id`, `technicienNom` / `technicien.nom`, `archive` / `is_archived`.
- Commentaire : `id`, `ticketId` / `ticket_id`, `auteurId` / `auteur_id` / `auteur.id`, `auteurNom` / `auteur.nom`, `auteurRole` / `auteur.role`, `contenu`, `estInterne` / `is_internal`, `date` / `createdAt`.
- Historique : `id`, `ticketId` / `ticket_id`, `action`, `details`, `ancienneValeur` / `ancienne_valeur`, `nouvelleValeur` / `nouvelle_valeur`, `auteurNom` / `auteur.nom`, `auteurRole` / `auteur.role`, `date`.

---

### E. Utilisateurs et Profil (`src/services/userService.js`)

| Méthode & Route | Accès backend attendu | Description & Corps |
|---|---|---|
| `GET /utilisateurs` | `ROLE_ADMIN` | Liste complète des comptes (`id`, `nom`, `email`, `role`/`roles`, `actif`/`isActive`, `telephone`, `departement`, `dateCreation`/`createdAt`, `ticketsCrees`, `ticketsTraites`) |
| `GET /utilisateurs?role=ROLE_TECHNICIEN` | `ROLE_ORGANISATEUR`, `ROLE_ADMIN` | Liste **minimale** des techniciens (`id`, `nom`, `specialite`) uniquement pour `ModaleAffectation.jsx` (`ticketService.recupererTechniciens`) — aucune donnée sensible ni gestion de compte exposée |
| `POST /utilisateurs` | `ROLE_ADMIN` | Création administrative (hachage via `UserPasswordHasherInterface`) : `{ nom, email, role, mot_de_passe, telephone?, departement? }` |
| `PATCH /utilisateurs/{id}` | `ROLE_ADMIN` | Modification compte / rôle / suspension : `{ nom?, email?, role?, actif?, telephone?, departement? }` |
| `PATCH /me` | Authentifié (**enrichissement UX**) | Mise à jour infos personnelles autorisées (jamais le rôle) : `{ nom, telephone?, departement? }` |
| `POST /me/mot-de-passe` | Authentifié (**hypothétique**) | Changement de mot de passe : `{ current_password, new_password }` |

---

### F. Notifications & Temps réel Mercure (`src/services/notificationService.js`, `src/contexts/NotificationProvider.jsx`, `src/hooks/useMercure.js`)

| Méthode & Route | Description |
|---|---|
| `GET /notifications` | Liste des notifications de l'utilisateur connecté |
| `PATCH /notifications/{id}/lire` | Marque une notification comme lue |
| `PATCH /notifications/tout-lire` | Marque toutes les notifications de l'utilisateur comme lues |
| **SSE Mercure** (`VITE_MERCURE_URL`) | Abonnement `EventSource` (`withCredentials: true`, cookie `mercureAuthorization`) sur `?topic=eventdesk/users/{id}/notifications`, désactivable par la préférence utilisateur `tempsReelMercure` |

**Champs acceptés (`normaliserNotification` — utilisé en REST et dans le flux SSE Mercure) :** `id`, `type`, `titre`, `message`, `lue`, `dateEnvoi` / `date_envoi`, `lien` (ou `ticket_id` converti automatiquement en `/tickets/{ticket_id}`).

---

### G. Paramètres SLA et Workflow (`src/services/parametreService.js`)

| Méthode & Route | Statut | Accès | Corps JSON attendu |
|---|---|---|---|
| `GET /parametres/sla-workflow` | **Hypothétique** | `ROLE_ADMIN` | `{ delaisHeures: { CRITIQUE, HAUTE, MOYENNE, BASSE }, seuilAlertePourcent, alerteEmailDepassement, alerteTempsReelMercure, motifObligatoireReouverture, clotureAutoApresJours }` |
| `PUT /parametres/sla-workflow` | **Hypothétique** | `ROLE_ADMIN` | Même objet JSON (valide `CRITIQUE ≤ HAUTE ≤ MOYENNE ≤ BASSE` et délais > 0) |

---

## 4. Matrice de sécurité RBAC & Security Voters Symfony (obligatoire côté serveur)

> **RÈGLE DE SÉCURITÉ ABSOLUE :**
> Tout le cloisonnement implémenté dans le frontend React (`ProtectedRoute`, `permissions.js`, `PaletteCommandes`, `PageDetailTicket`, `PageDetailEvenement`, `SectionCommentaires`, `HistoriqueTicket`) ne constitue **qu'une ergonomie et une défense en profondeur**. L'API Symfony **doit impérativement vérifier chaque requête via le jeton JWT (`LexikJWTAuthenticationBundle`), `#[IsGranted]` et des Symfony Security Voters dédiés**, et retourner **`403 Forbidden`** en cas de violation.

| Domaine / Action | `ROLE_CLIENT` | `ROLE_TECHNICIEN` | `ROLE_ORGANISATEUR` | `ROLE_ADMIN` | Contrôle Symfony requis |
|---|---|---|---|---|---|
| **Gestion comptes / inscriptions / rôles** (`/utilisateurs`, `POST /utilisateurs`, `PATCH /utilisateurs/{id}`) | Interdit (`403`) | Interdit (`403`) | Interdit (`403`) | **Autorisé** | `#[IsGranted('ROLE_ADMIN')]` (aucune route publique `/register`) |
| **Liste minimale des techniciens** (`GET /utilisateurs?role=ROLE_TECHNICIEN`) | Interdit (`403`) | Interdit (`403`) | **Lecture minimale** | **Lecture minimale** | Contrôleur / DTO minimal (`id`, `nom`, `specialite`) |
| **Paramètres SLA & workflow** (`/parametres`) | Interdit (`403`) | Interdit (`403`) | Interdit (`403`) | **Autorisé** | `#[IsGranted('ROLE_ADMIN')]` |
| **Consultation événements** (`GET /evenements`, `GET /evenements/{id}`) | **Actifs uniquement** (lecture seule) | **Interdit (`403`)** | **Tous** (actifs & archivés) | **Tous** | `EvenementVoter::VIEW` + filtre Doctrine `archive = false` pour `ROLE_CLIENT` |
| **Création / modification / archivage événement** (`POST` / `PATCH /evenements`) | Interdit (`403`) | Interdit (`403`) | **Autorisé** | **Autorisé** | `EvenementVoter::MANAGE` (jamais de `DELETE` physique) |
| **Liste & détail tickets** (`GET /tickets`, `GET /tickets/{id}`) | **Ses tickets actifs uniquement** (`demandeur_id = user.id`) | **Ses tickets affectés actifs uniquement** (`technicien_id = user.id`) | **Tous** | **Tous** | Doctrine Query Extension + `TicketVoter::VIEW` (`403` sur accès direct par ID hors périmètre) |
| **Création de ticket** (`POST /tickets`) | **Autorisé** (événement actif) | Interdit (`403`) | **Autorisé** | **Autorisé** | `TicketVoter::CREATE` + vérification `evenement.archive === false` |
| **Qualification, priorité, affectation, archivage** (`PATCH /tickets/{id}`, `/affecter`, `/archiver`) | Modification limitée à ses tickets `NOUVEAU`/`OUVERT` ; affectation/archivage interdits | Interdit (`403`) | **Autorisé** | **Autorisé** | `TicketVoter::EDIT` / `TicketVoter::ASSIGN` / `TicketVoter::ARCHIVE` |
| **Transitions workflow** (`PATCH /tickets/{id}/statut`) | `RESOLU → CLOTURE` (ses tickets) | `AFFECTE → EN_COURS → RESOLU` (ses tickets affectés) | Toutes transitions + **réouverture `CLOTURE → OUVERT` exclusive** | Toutes sauf réouverture `CLOTURE → OUVERT` | Symfony Workflow + `TicketVoter::TRANSITION` |
| **Notes internes** (`commentaires` & `historique` avec `is_internal = true`) | **Totalement invisibles & création interdite** | Lecture & création (ses tickets) | Lecture & création | Lecture & création | Filtrage Doctrine systématique `is_internal = false` + forçage `false` à l'écriture pour `ROLE_CLIENT` |
