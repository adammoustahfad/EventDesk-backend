# EventDesk — Contexte du projet

> Application web de gestion d'événements et de suivi des tickets (incidents / demandes).
> Projet académique — Filière **Ingénierie Informatique et Réseaux (3IIR)**, Groupe G8, année 2026–2027.
> Équipe : Adam Moustahfad, Youssef El Wafi, Mohamed Amine Tiicht — Encadrant : Youness Tace.
> Source : `Cahier_des_charges_EventDesk_UML (2).docx`

## 1. Résumé

Lors de l'organisation d'un événement, les demandes et incidents arrivent par plusieurs canaux (téléphone, e-mail, messagerie). EventDesk centralise les **événements** et les **tickets** associés, du signalement jusqu'à la résolution.

### Problématique
- Informations dispersées → doublons et oublis.
- Délais de prise en charge suivis à la main, sans alerte de retard.
- Historique des interventions difficile à retrouver.

### Objectifs
- Créer des événements et signaler des tickets en ligne.
- Qualifier, prioriser et affecter chaque ticket à un technicien.
- Calculer automatiquement les délais (SLA) et alerter en cas de dépassement.
- Offrir un tableau de bord clair pour chaque rôle.

## 2. Acteurs / rôles

| Rôle | Responsabilités |
|---|---|
| **Client / Participant** | Consulte les événements, crée ses tickets, suit leur avancement, valide la clôture. |
| **Technicien** | Consulte ses tickets affectés, intervient, ajoute des notes, change les statuts. |
| **Organisateur** | Crée/gère les événements, qualifie, priorise et affecte les tickets. |
| **Administrateur** | Gère utilisateurs, rôles et paramètres (SLA, workflow). |

## 3. Besoins fonctionnels

### Base
- Inscription (faite par l'administrateur), connexion, gestion des rôles.
- Événements : créer, modifier, consulter, archiver.
- Tickets : créer, consulter, modifier, avec **référence unique**.
- Statuts : `Nouveau` → `Ouvert` → `Affecté` → `En cours` → `Résolu` → `Clôturé`.

### Avancées
- **Recherche intelligente** : filtre par texte, statut, priorité, événement.
- **Affectation** d'un ticket à un technicien (avec notification).
- **SLA** : échéance selon la priorité (Critique, Haute, Moyenne, Basse) + alerte de dépassement.
- **Commentaires** : publics (visibles du demandeur) et notes internes (équipe uniquement).
- **Historique** : chaque modification (auteur, date, valeurs).
- **Notifications** e-mail + temps réel : ticket créé, affecté, changement de statut, alerte SLA.
- **Tableau de bord** : indicateurs de volume, SLA et charge selon le rôle.

### Règles de gestion
1. Chaque ticket a une référence unique et est lié à un événement actif.
2. Seuls l'Administrateur et l'Organisateur peuvent affecter un ticket.
3. Un ticket clôturé est verrouillé, sauf réouverture par l'organisateur.
4. Les notes internes ne sont jamais visibles par le client.
5. Pas de suppression définitive : événements et tickets sont **archivés**.
6. Délais cibles de résolution :

| Priorité | Délai |
|---|---|
| Critique | 2 h |
| Haute | 8 h |
| Moyenne | 24 h |
| Basse | 72 h |

## 4. Besoins non fonctionnels
- **Performance** : réponse < 2 s pour les opérations courantes.
- **Sécurité** : mots de passe hachés, authentification JWT, HTTPS, contrôle d'accès par rôle.
- **Ergonomie** : interface simple et responsive (desktop + mobile).
- **Maintenabilité** : code organisé, versionné avec Git, documenté.

## 5. Architecture technique, technologies et bibliothèques

Frontend React ⇄ API REST Symfony (JSON / JSON-LD) ⇄ MySQL 8 (+ Mercure SSE pour le temps réel).

### Vue par couche

| Couche | Technologies | Statut |
|---|---|---|
| **Frontend** | React 19 (JavaScript ES6+ / JSX — sans TypeScript), Vite 8 (Rolldown), React Router DOM 7, Axios, Tailwind CSS v4, shadcn/ui (`radix-ui`), Lucide React, Sonner, Recharts 3 | Implémenté (mode démo vérifié) |
| **Typographie & Design** | Google Fonts (**Plus Jakarta Sans** & **JetBrains Mono**), variables CSS centralisées (`shadcn-tokens.css`), thèmes clair (Stripe) & sombre (Linear), palette Indigo/Violet (`#4f46e5` / `#6366f1`) | Implémenté |
| **Qualité & Tests Frontend** | Oxlint, Vitest, Jest, Testing Library (`react`, `jest-dom`, `user-event`), jsdom, Babel (pour Jest), Playwright (E2E Chrome) | Implémenté |
| **Backend** | Symfony 7 (PHP ≥ 8.3), API Platform, Doctrine ORM, NelmioCorsBundle | Prévu (non encore créé) |
| **Base de données** | MySQL 8.0+ | Prévue (non encore créée) |
| **Authentification** | LexikJWTAuthenticationBundle (JWT) | Côté client prêt / Backend à créer |
| **Workflow & tâches** | Symfony Workflow, Symfony Messenger, Symfony Mailer | Côté client prêt / Backend à créer |
| **Temps réel** | Mercure (Server-Sent Events via `EventSource`) | Hook `useMercure` prêt / Hub à déployer |
| **Outils & Environnement** | Node.js `v22.20.0`, npm `10.9.3`, Git/GitHub, Docker, Postman, PHPUnit | Node/npm actifs ; Git/Docker/PHPUnit à mettre en place |

### Inventaire complet des bibliothèques Frontend (`frontend/package.json`)

#### Bibliothèques de production (`dependencies` — 13 packages)

| Bibliothèque | Version (`package.json` / installée) | Rôle précis dans EventDesk |
|---|---|---|
| `react` | `^19.3.1` / `19.3.1` | Bibliothèque principale d'interface utilisateur (composants fonctionnels, hooks, `React.lazy`, `memo`). |
| `react-dom` | `^19.3.1` / `19.3.1` | Montage et rendu de l'application React dans le DOM (`src/main.jsx`). |
| `react-router-dom` | `^7.18.8` / `7.18.8` | Routage SPA, routes imbriquées, `ProtectedRoute`, `PublicRoute`, paramètres d'URL (`useParams`, `useSearchParams`). |
| `axios` | `^1.22.0` / `1.22.0` | Client HTTP REST centralisé (`src/services/api.js`) avec intercepteurs JWT et gestion des erreurs 401/réseau/API Platform. |
| `tailwindcss` | `^4.3.5` / `4.3.5` | Framework CSS utilitaire (configuration CSS-first `@theme inline` et `@custom-variant dark` dans `src/index.css`). |
| `@tailwindcss/vite` | `^4.3.5` / `4.3.5` | Intégration native de Tailwind CSS v4 dans le pipeline Vite 8. |
| `radix-ui` | `^1.9.1` / `1.9.1` | Primitives UI accessibles sous-jacentes aux 27 composants shadcn/ui (`Dialog`, `AlertDialog`, `Select`, `DropdownMenu`, `Tabs`, `Tooltip`, `Popover`, `Switch`, `Checkbox`, `Avatar`, `Separator`, `Sheet`). |
| `lucide-react` | `^1.94.0` / `1.94.0` | Bibliothèque d'icônes vectorielles SVG utilisée dans la sidebar, le header, les KPIs, boutons et formulaires. |
| `recharts` | `^3.11.3` / `3.11.3` | Bibliothèque de graphiques interactifs du tableau de bord (statuts, priorités, évolution, respect SLA, charge des techniciens). |
| `sonner` | `^2.0.8` / `2.0.8` | Notifications toast légères et accessibles (`ToastProvider.jsx` / `src/components/ui/sonner.jsx`), synchronisées avec le thème clair/sombre. |
| `class-variance-authority` | `^0.7.1` / `0.7.1` | Déclaration structurée des variantes de composants UI (`Button`, `Badge`, etc.). |
| `clsx` | `^2.1.1` / `2.1.1` | Composition conditionnelle de classes CSS (utilisée par le helper `cn` dans `src/lib/utils.js`). |
| `tailwind-merge` | `^3.7.3` / `3.7.3` | Fusion intelligente des classes Tailwind sans conflits (combinée à `clsx` dans `src/lib/utils.js`). |

#### Bibliothèques et outils de développement & tests (`devDependencies` — 20 packages)

| Bibliothèque / Outil | Version (`package.json` / installée) | Rôle précis dans EventDesk |
|---|---|---|
| `vite` | `^8.4.4` / `8.4.4` | Serveur de développement HMR et bundler de production Rolldown avec `codeSplitting` (`vite.config.js`). |
| `@vitejs/plugin-react` | `^6.3.1` / `6.3.1` | Support React / Fast Refresh pour Vite 8 et Vitest. |
| `@vitejs/devtools` | `^0.9.2` / `0.9.2` | Outils d'inspection Vite en mode développement (`apply: 'serve'`). |
| `@vitejs/devtools-rolldown` | `^0.9.2` / `0.9.2` | Extension DevTools dédiée au bundler Rolldown de Vite 8. |
| `@vitejs/devtools-vite` | `^0.9.2` / `0.9.2` | Intégration des DevTools dans le serveur de développement Vite. |
| `oxlint` | `^1.97.0` / `1.98.0` | Linter ultra-rapide (plugins `react` et `oxc`, 104 règles, `.oxlintrc.json`). |
| `vitest` | `^5.1.2` / `5.1.2` | Framework de tests unitaires et composants React (`tests/vitest/`, `vitest.config.js`). |
| `jest` | `^30.5.2` / `30.5.2` | Second framework de tests unitaires, services et composants (`tests/jest/`, `jest.config.cjs`). |
| `babel-jest` | `^30.5.2` / `30.5.2` | Transformateur Babel permettant à Jest d'exécuter les fichiers ESM et JSX du projet. |
| `jest-environment-jsdom` | `^30.5.2` / `30.5.2` | Environnement DOM simulé pour l'exécution des tests composants Jest. |
| `@babel/core` | `^8.1.9` / `8.1.9` | Compilateur JavaScript/JSX utilisé par `babel-jest`. |
| `@babel/preset-env` | `^8.1.5` / `8.1.5` | Preset Babel ciblant la version courante de Node pour Jest. |
| `@babel/preset-react` | `^8.1.5` / `8.1.5` | Preset Babel (`runtime: 'automatic'`) pour transpiler le JSX dans Jest. |
| `@testing-library/react` | `^16.3.3` / `16.3.3` | Rendu et requêtes accessibles pour les tests de composants React (Vitest et Jest). |
| `@testing-library/jest-dom` | `^8.0.0` / `8.0.0` | Matchers d'assertions DOM (`toBeInTheDocument`, `toBeDisabled`, etc.) pour Vitest et Jest. |
| `@testing-library/user-event` | `^14.6.15` / `14.6.15` | Simulation réaliste des interactions utilisateur (clics, saisie clavier) dans les tests. |
| `jsdom` | `^29.1.1` / `29.1.1` | Implémentation DOM navigateur en Node.js utilisée par Vitest et Jest. |
| `@playwright/test` | `^1.66.1` / `1.66.1` | Framework de tests End-to-End navigateur (`e2e/`, Google Chrome local via `playwright.config.js`). |
| `@types/react` | `^19.3.3` / `19.3.4` | Définitions de types pour l'autocomplétion IDE uniquement (le code reste 100 % JavaScript). |
| `@types/react-dom` | `^19.3.0` / `19.3.0` | Définitions de types ReactDOM pour l'autocomplétion IDE uniquement. |

> **Technologies retirées / abandonnées au fil du projet :** Bootstrap 5, Bootstrap Icons, police Google Fonts `Inter` (remplacée par Plus Jakarta Sans + JetBrains Mono), palette verte initiale (`#177245`), et section interne `Développement` (`/apercu-design`, `/tests-ui`).

## 6. Modèle de données

| Entité | Attributs principaux |
|---|---|
| Utilisateur | id, nom, email, mot_de_passe, rôle |
| Événement | id, titre, description, date_debut, date_fin, lieu, organisateur_id |
| Ticket | id, référence, titre, description, priorité, statut, échéance, event_id, demandeur_id, technicien_id |
| Commentaire | id, contenu, is_internal, date, ticket_id, auteur_id |
| Historique | id, action, détails, date, ticket_id, auteur_id |
| Notification | id, message, lue, date_envoi, utilisateur_id |

Relations clés : un Organisateur a plusieurs Événements ; un Événement a plusieurs Tickets ; un Ticket a un demandeur et (optionnellement) un technicien, plusieurs Commentaires, Historiques ; un Utilisateur reçoit plusieurs Notifications.

## 7. Diagrammes UML (dans le cahier des charges)
Cas d'utilisation, classes, états-transitions du ticket (et séquence à fournir).

## 8. Livrables
- Code source sur GitHub.
- Diagrammes UML (cas d'utilisation, classes, séquence, états-transitions).
- Base de données (migrations + données de test).
- Guide d'installation et rapport.
- Présentation et démonstration.

## 9. Hors périmètre (v1)
Application mobile native, billetterie avec paiement en ligne, hébergement distant.

---

## 10. État actuel du dépôt

```
EventDesk/
├── .gitignore           # exclusions Git globales (frontend + futur backend Symfony)
├── AI_HANDOVER/         # documentation complète de transfert et reprise du projet
├── Cahier_des_charges_EventDesk_UML (2).docx
├── CONTEXT.md
└── frontend/            # Frontend React 19 + Vite 8 + Tailwind CSS v4 + shadcn/ui + Recharts
    ├── .env             # ignoré par Git (VITE_API_URL, VITE_USE_MOCK_API, VITE_MERCURE_URL)
    ├── .env.example     # modèle versionné
    ├── README.md        # guide complet d'installation, d'architecture et de contribution
    ├── docs/
    │   └── API_SYMFONY.md   # contrat détaillé des endpoints Symfony / API Platform / JWT / Mercure
    ├── tests/           # suites unitaires et composants (vitest/ et jest/)
    ├── e2e/             # suites End-to-End Playwright (Chrome)
    └── src/
        ├── components/  (ui [shadcn/ui], common, layout, dashboard, events, tickets, users, notifications)
        ├── contexts/    (ThemeProvider, ToastProvider [Sonner], AuthProvider, NotificationProvider)
        ├── hooks/       (useAuth, useTheme, useToast, useNotifications, useMercure, useDebounce, useStockageLocal)
        ├── layouts/     (MainLayout, AuthLayout)
        ├── lib/         (utils.js : cn)
        ├── pages/       (auth, dashboard, events, tickets, users, settings, notifications, profile)
        ├── routes/      (AppRoutes avec code-splitting, ProtectedRoute, PublicRoute)
        ├── services/    (api, apiHelpers, auth, dashboard, event, ticket, user, notification, parametre + mock/)
        ├── styles/      (shadcn-tokens.css, animations.css)
        └── utils/       (configuration, constantes, gestionJeton, permissions, workflow, sla, formatDate, formatTexte, navigation)
```

- **Backend Symfony : pas encore créé** (aucun dossier `backend/`).
- **Frontend** : complet, migré à 100 % sur Tailwind CSS v4 + shadcn/ui (Bootstrap retiré) et testé en mode démonstration (`VITE_USE_MOCK_API=true`), prêt à être connecté à Symfony (`VITE_USE_MOCK_API=false`, voir `frontend/docs/API_SYMFONY.md`).

### Stack frontend (`frontend/package.json`)
Voir l'inventaire exhaustif des **13 bibliothèques de production** et **20 bibliothèques/outils de développement et de tests** détaillé en **section 5** ci-dessus (ainsi que dans `AI_HANDOVER/TECHNICAL_ARCHITECTURE.md`).

### Commandes
```bash
cd frontend
npm install
npm run dev          # serveur de dev Vite (http://localhost:5173)
npm run lint         # analyse statique Oxlint
npm test             # lance Vitest (tests/vitest/) puis Jest (tests/jest/)
npm run test:vitest  # tests unitaires et composants Vitest
npm run test:jest    # tests unitaires, services et composants Jest
npm run test:e2e     # tests End-to-End Playwright (Chrome)
npm run build        # build de production -> dist/
npm run preview      # prévisualisation locale du build
```

## 11. Prochaines étapes côté Backend
1. Initialiser le backend Symfony 7 (API Platform, Doctrine ORM, LexikJWTAuthenticationBundle, NelmioCorsBundle) + Docker / MySQL 8.
2. Implémenter les entités, migrations, fixtures et endpoints documentés dans `frontend/docs/API_SYMFONY.md`.
3. Configurer Symfony Workflow, Symfony Mailer, Symfony Messenger et Mercure.
4. Passer `VITE_USE_MOCK_API=false` dans `frontend/.env` pour basculer sur l'API réelle, puis finaliser les tests PHPUnit, diagrammes UML et rapport.

## 12. Conventions pour l'assistant IA
- Langue de la doc et de l'UI : **français**.
- Respecter les règles de gestion (§3) : pas de suppression physique, notes internes masquées au client, affectation réservée Admin/Organisateur.
- Accès aux routes selon le rôle (Client, Technicien, Organisateur, Administrateur).
