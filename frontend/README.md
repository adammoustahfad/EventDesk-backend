# EventDesk — Frontend React

Application web de gestion d'événements et de suivi des tickets (incidents et demandes), du signalement jusqu'à la résolution et la clôture.

> Projet académique — Filière **Ingénierie Informatique et Réseaux (3IIR)**, Groupe G8 (2026–2027).  
> Équipe : Adam Moustahfad, Youssef El Wafi, Mohamed Amine Tiicht — Encadrant : Youness Tace.

---

## 1. Technologies utilisées

- **React 19** & **JavaScript (ES Modules / JSX)**
- **Vite 8** (serveur de développement rapide et build de production)
- **React Router DOM 7** (navigation, routes protégées et redirections par rôle)
- **Axios** (requêtes REST et intercepteurs JWT)
- **Tailwind CSS v4** & **Design System SaaS** (composants Radix UI, police **Plus Jakarta Sans** + `tabular-nums`, palette Indigo / Violet `#4f46e5` / `#6366f1`, thèmes clair Stripe & sombre Linear)
- **Lucide React** (iconographie vectorielle cohérente)
- **Sonner** (notifications toast fluides synchronisées avec le thème)
- **Recharts** (graphiques interactifs du tableau de bord branchés sur `--chart-1..5`)
- **Oxlint** (analyse statique et qualité de code)

Backend prévu : **Symfony 7**, **API Platform**, **Doctrine ORM**, **MySQL 8**, **LexikJWTAuthenticationBundle**, **Symfony Workflow**, **Symfony Mailer**, **Mercure**.

---

## 2. Prérequis

- **Node.js** ≥ 20 (testé avec Node 22)
- **npm** ≥ 10

---

## 3. Installation et configuration

```bash
cd frontend
npm install
```

### Variables d'environnement

Copiez le fichier modèle `.env.example` vers `.env` :

```bash
cp .env.example .env
```

Variables disponibles dans `.env` :

| Variable | Exemple | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api` | URL de base de l'API REST Symfony (sans slash final). |
| `VITE_USE_MOCK_API` | `true` | `true` = mode démonstration (données fictives, sans backend) ; `false` = appels réels vers Symfony. |
| `VITE_MERCURE_URL` | `http://localhost:3000/.well-known/mercure` | URL du hub Mercure pour les notifications en temps réel (optionnel). |

> **Sécurité GitHub :** le fichier `.env` est ignoré par `.gitignore`. Ne publiez jamais de secrets ou de clés dans le dépôt.

---

## 4. Commandes de lancement

```bash
npm run dev          # Démarre le serveur de développement (http://localhost:5173)
npm run lint         # Vérifie la qualité du code avec Oxlint
npm test             # Exécute toutes les suites unitaires (Vitest + Jest)
npm run test:vitest  # Exécute uniquement la suite Vitest (tests/vitest/)
npm run test:jest    # Exécute uniquement la suite Jest (tests/jest/)
npm run test:e2e     # Exécute la suite End-to-End Playwright (Chrome)
npm run build        # Génère le build de production dans dist/
npm run preview      # Prévisualise le build de production en local
```

---

## 5. Comptes de démonstration (`VITE_USE_MOCK_API=true`)

Tant que le backend Symfony n'est pas démarré, l'application fonctionne avec 4 comptes fictifs pré-remplissables en un clic depuis la page de connexion (le mot de passe de démonstration est défini dans la constante `MOT_DE_PASSE_DEMO` de `src/services/mock/utilisateursDemo.js`) :

| Rôle | Adresse e-mail | Page d'accueil |
|---|---|---|
| **Administrateur** (`ROLE_ADMIN`) | `admin@exemple.test` | `/tableau-de-bord` |
| **Organisateur** (`ROLE_ORGANISATEUR`) | `salma.bennani@exemple.test` | `/tableau-de-bord` |
| **Technicien** (`ROLE_TECHNICIEN`) | `yassine.idrissi@exemple.test` | `/tickets` |
| **Client / Participant** (`ROLE_CLIENT`) | `karim.alaoui@exemple.test` | `/evenements` |

Un bandeau Indigo/Violet en haut de l'application rappelle que les données sont fictives et permet de basculer rapidement d'un rôle à l'autre ou de simuler l'expiration du JWT.

---

## 6. Architecture du dossier `src/`

```text
src/
├── components/
│   ├── ui/              # Design System shadcn/ui (24 familles : Button, Card, Dialog, AlertDialog, Select, Sidebar, Table, Tabs, Sheet, Popover, Sonner...)
│   ├── common/          # Composants métier réutilisables (Carte, Modale, ModaleConfirmation, Pagination, TableauAnime, Squelette, EtatVide...)
│   ├── layout/          # Sidebar, Header, BarreRecherche, MenuNotifications, MenuProfil, BoutonTheme, BandeauDemonstration
│   ├── dashboard/       # Cartes KPI, FiltrePeriode, TimelineWorkflow et les 5 graphiques Recharts
│   ├── events/          # CarteEvenement, BarreFiltresEvenements, FormulaireEvenement, BadgeStatutEvenement
│   ├── tickets/         # TicketCard, IndicateurSla, ActionsWorkflow, SectionCommentaires, HistoriqueTicket...
│   ├── users/           # FormulaireUtilisateur, ModaleDetailUtilisateur
│   └── notifications/   # NotificationItem
├── contexts/            # AuthProvider, ThemeProvider, ToastProvider (Sonner), NotificationProvider
├── hooks/               # useAuth, useTheme, useToast, useNotifications, useMercure, useDebounce, useStockageLocal
├── layouts/             # MainLayout (espace connecté shadcn/ui Sidebar) et AuthLayout (connexion)
├── lib/                 # utils.js (helper cn = clsx + tailwind-merge)
├── pages/
│   ├── auth/            # Connexion, mot de passe oublié, réinitialisation
│   ├── dashboard/       # Tableau de bord différencié par rôle
│   ├── events/          # Liste et détail d'événement
│   ├── tickets/         # Liste et détail de ticket (workflow, SLA, commentaires, historique)
│   ├── users/           # Gestion administrative des utilisateurs (Admin)
│   ├── settings/        # Paramètres SLA et workflow (Admin)
│   ├── notifications/   # Centre de notifications temps réel
│   └── profile/         # Profil personnel, mot de passe et préférences
├── routes/              # AppRoutes (code-splitting), ProtectedRoute, PublicRoute
├── services/            # api.js, apiHelpers.js, authService, dashboardService, eventService, ticketService, userService, notificationService, parametreService + dossier mock/
├── styles/              # shadcn-tokens.css (palette centralisée clair/sombre) et animations.css
└── utils/               # configuration.js, constantes.js, permissions.js, workflow.js, sla.js, formatDate.js, formatTexte.js, gestionJeton.js, navigation.js
```

---

## 7. Fonctionnalités principales

- **Authentification JWT & Rôles** : connexion, déconnexion, détection d'expiration de session (`401` sans boucle de redirection), récupération/réinitialisation de mot de passe, protection des routes par rôle (inscription publique désactivée conformément au cahier des charges).
- **Tableaux de bord par rôle** : KPIs animés, filtres de période (`7 j`, `30 j`, `90 j`), timeline workflow et 5 graphiques interactifs Recharts (statuts, priorités, évolution, respect des SLA, charge des techniciens).
- **Événements** : recherche, filtres calendrier et archivage, tri, vue Cartes / Tableau, pagination, création/modification validée, détails et archivage sans suppression définitive.
- **Tickets & Workflow** : référence unique, création liée à un événement actif, recherche intelligente, filtres multiples, affectation (Organisateur / Admin), transitions strictes `Nouveau → Ouvert → Affecté → En cours → Résolu → Clôturé` (+ réouverture réservée à l'Organisateur), suivi SLA (`2 h`, `8 h`, `24 h`, `72 h`), commentaires publics, notes internes **strictement masquées au Client** et historique complet.
- **Administration & Notifications** : gestion administrative des utilisateurs/rôles, configuration SLA & workflow, centre de notifications synchronisé avec la cloche d'en-tête et prêt pour Mercure, profil et préférences (thème clair/sombre).

---

## 8. Intégration avec le backend Symfony

Consultez le contrat détaillé des endpoints REST, formats JSON/API Platform, JWT et Mercure dans [`docs/API_SYMFONY.md`](./docs/API_SYMFONY.md).

---

## 9. Guide pour les collaborateurs

1. **Avant de coder** : lancez `npm run dev` et vérifiez que `npm run lint` passe sans avertissement.
2. **Conventions du projet** :
   - Écrire les commentaires métier et les libellés d'interface en **français**.
   - Conserver des composants courts et réutilisables (éviter de placer de la logique métier dans `App.jsx`).
   - Ne jamais mélanger données fictives (`src/services/mock/`) et appels API réels.
   - Ne jamais considérer les contrôles frontend comme une sécurité : toutes les autorisations doivent aussi être vérifiées par Symfony.
3. **Avant chaque commit / Pull Request** :
   ```bash
   npm run lint
   npm run build
   ```
