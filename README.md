# EventDesk - Backend (API)

Ce dépôt contient le backend du projet **EventDesk**, une plateforme de gestion d'événements. Il expose une API REST via API Platform et gère l'authentification par jetons JWT.

## 🛠️ Installation (Windows / XAMPP)

Suivez ces étapes scrupuleusement pour installer l'environnement de développement.

### 1. Prérequis
- **PHP 8.2+** (installé via XAMPP ou autre). Vérifiez que les extensions suivantes sont activées dans votre `php.ini` :
  - `zip`, `sodium`, `intl`, `mbstring`, `pdo_mysql`, `openssl`, `curl`, `fileinfo`.
- **Composer**
- **Docker Desktop** (pour la base de données)
- **Git**

### 2. Clonage et dépendances
```powershell
git clone <url-du-depot>
cd eventdesk-backend
composer install
```

### 3. Configuration locale
Copiez le fichier d'exemple et adaptez-le :
```powershell
copy .env .env.example .env.local
```
Dans `.env.local`, vérifiez que `DATABASE_URL` correspond au port Docker (3307) :
`DATABASE_URL="mysql://root:root@127.0.0.1:3307/eventdesk?serverVersion=8.0&charset=utf8mb4"`

### 4. Base de données (Docker)
Démarrez MySQL et phpMyAdmin :
```powershell
docker compose up -d
```
Créez la base et jouez les migrations :
```powershell
php bin/console doctrine:database:create --if-not-exists
php bin/console doctrine:migrations:migrate --no-interaction
php bin/console doctrine:fixtures:load --no-interaction
```

### 5. Authentification JWT (Important)
Générez votre paire de clés privées/publiques. Sous Windows/XAMPP, vous devez préciser le chemin vers la config OpenSSL :
```powershell
# Remplacez le chemin ci-dessous par votre propre chemin XAMPP si nécessaire
$env:OPENSSL_CONF="C:\xampp\apache\conf\openssl.cnf"
php bin/console lexik:jwt:generate-keypair
```
*Note : Si vous avez une erreur "No such process", vérifiez que le dossier `config/jwt` existe.*

### 6. Lancement
```powershell
php -S 127.0.0.1:8000 -t public
```
- **API** : [http://127.0.0.1:8000/api](http://127.0.0.1:8000/api)
- **Documentation (Swagger)** : [http://127.0.0.1:8000/api/docs](http://127.0.0.1:8000/api/docs)
- **phpMyAdmin** : [http://localhost:8081](http://localhost:8081)

## 👤 Comptes de test
Les fixtures (`doctrine:fixtures:load`) créent les comptes suivants (Mot de passe identique à l'email sans le domaine, ex: `admin` pour l'admin) :
- **Admin** : `admin@eventdesk.test` / `admin`
- **Organisateur** : `o.laurent@eventdesk.test` / `organisateur`
- **Client** : `client.un@eventdesk.test` / `client`

## 🚧 État d'avancement
- [x] Authentification JWT
- [x] CRUD Utilisateurs (sécurisé)
- [x] CRUD Événements (avec archivage et Voter)
- [x] CRUD Tickets (achat, calcul prix, référence)
- [x] CRUD Commentaires (auteur auto, rating)
- [ ] Phase 4 bis : Filtre `roles` sur `/api/users` (en cours)
- [ ] Phase 8 : Documentation complète et contrat d'API technique (en cours)

## ⚠️ Règles de contribution
1. Ne **jamais** pousser votre fichier `.env.local` ni vos clés `.pem` dans `config/jwt/`.
2. Ne travaillez **jamais** directement sur `main` ou `develop`.
3. Créez une branche `feature/nom-de-votre-tache` à partir de `develop`.
4. Faites un `git pull` régulier avant de commencer à coder.
