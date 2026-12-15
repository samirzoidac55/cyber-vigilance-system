# Guide d'Installation — Cyber Vigilance System

## Prérequis

| Outil | Version minimale | Téléchargement |
|---|---|---|
| Node.js | 20.x LTS | https://nodejs.org |
| npm | 10.x (inclus avec Node.js) | — |
| MongoDB | 7.x | https://mongodb.com/try/download/community |
| Git | 2.x | https://git-scm.com |
| Docker + Docker Compose | Docker 24+ | https://docker.com (optionnel) |

---

## Option 1 — Docker Compose (5 minutes)

La méthode la plus simple. Aucun prérequis sauf Docker.

```bash
# 1. Cloner le projet
git clone https://github.com/samirzoidac55/cyber-vigilance-system.git
cd cyber-vigilance-system

# 2. Démarrer tous les services
docker compose up --build

# 3. Dans un second terminal, peupler la base de données
docker exec cvs-backend node seeds/seed.js
```

**Accès :**
- Frontend : http://localhost:5173
- API : http://localhost:5000
- MongoDB : localhost:27017

Pour arrêter :
```bash
docker compose down          # Arrêter (garde les données)
docker compose down -v       # Arrêter et supprimer les données
```

---

## Option 2 — Installation Locale (Windows)

### Étape 1 — Cloner le projet

```bash
git clone https://github.com/samirzoidac55/cyber-vigilance-system.git
cd cyber-vigilance-system
```

### Étape 2 — Configurer MongoDB

Démarrer le service MongoDB Windows :
```bash
# Si installé comme service Windows
net start MongoDB

# Ou démarrer manuellement
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath "C:\data\db"
```

Ou utiliser MongoDB Atlas (cloud gratuit) : https://cloud.mongodb.com

### Étape 3 — Configurer le backend

```bash
cd backend

# Copier et éditer les variables d'environnement
cp .env.example .env
# Ouvrir .env dans un éditeur et vérifier MONGODB_URI

# Installer les dépendances
npm install

# Peupler la base de données avec des données de démo
npm run seed

# Démarrer le serveur en mode développement
npm run dev
```

Le backend démarre sur http://localhost:5000.

**Vérification :**
```bash
curl http://localhost:5000/health
# Réponse attendue: {"status":"ok","timestamp":"..."}
```

### Étape 4 — Configurer le frontend

Dans un **nouveau terminal** :
```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

Le frontend démarre sur http://localhost:5173.

---

## Variables d'environnement (`backend/.env`)

| Variable | Description | Valeur par défaut |
|---|---|---|
| `PORT` | Port du serveur Express | `5000` |
| `MONGODB_URI` | URI de connexion MongoDB | `mongodb://localhost:27017/cyber-vigilance` |
| `JWT_SECRET` | Clé secrète JWT (accessToken) | ⚠️ Changer en production |
| `JWT_EXPIRE` | Durée validité access token | `7d` |
| `JWT_REFRESH_SECRET` | Clé secrète refresh token | ⚠️ Changer en production |
| `JWT_REFRESH_EXPIRE` | Durée validité refresh token | `30d` |
| `FRONTEND_URL` | URL du frontend (CORS) | `http://localhost:5173` |
| `NODE_ENV` | Environnement | `development` |
| `OLLAMA_URL` | URL du serveur Ollama (IA optionnel) | `http://localhost:11434` |
| `OLLAMA_MODEL` | Modèle Ollama à utiliser | `llama3.2` |

---

## Réinitialisation de la base de données

```bash
cd backend
npm run seed:reset    # Efface tout et recrée les données de démo
```

---

## Résolution des problèmes courants

### "Cannot connect to MongoDB"
- Vérifier que MongoDB est démarré : `net start MongoDB`
- Vérifier `MONGODB_URI` dans `.env`

### "Port 5000 already in use"
- Changer `PORT=5001` dans `.env`
- Mettre à jour `vite.config.js` : `target: 'http://localhost:5001'`

### "Module not found"
```bash
cd backend && npm install
cd ../frontend && npm install
```

### L'IA ne répond pas
- Normal — le fallback basé sur règles prend le relais automatiquement
- Pour activer Ollama : installer depuis https://ollama.com, puis `ollama pull llama3.2`
