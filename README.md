<div align="center">

# Cyber Vigilance System (CVS)

**Tableau de Bord SOC en Temps Réel**

> Projet de fin de semestre — Génie Informatique — Stack MERN

[![Node](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=white)](https://mongodb.com)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://docker.com)
[![License](https://img.shields.io/badge/Licence-MIT-green)](LICENSE)

</div>

---

## Présentation

CVS est une plateforme Mini-SOC (Security Operations Center) permettant à des équipes de sécurité de surveiller des événements synthétiques, gérer des alertes, investiguer des incidents et générer des rapports. L'objectif pédagogique est de démontrer des compétences avancées en développement MERN Stack.

---

## Fonctionnalités

| Fonctionnalité | Description |
|---|---|
| **Tableau de bord** | Statistiques en temps réel avec graphiques Recharts |
| **Alertes de sécurité** | CRUD complet, filtres avancés, export CSV |
| **Gestion d'incidents** | Workflow complet, Kanban, timeline, SLA |
| **Simulateur d'événements** | Génération synthétique via Socket.IO |
| **Corrélation d'alertes** | Graphe React Flow, groupement intelligent |
| **Analyse IA** | Ollama (local) + fallback basé sur règles |
| **Rapports PDF** | Génération PDFKit, export CSV |
| **Notifications** | Temps réel Socket.IO, lecture/non-lu |
| **Journaux d'audit** | Traçabilité complète des actions |

---

## Stack Technique

| Couche | Technologies |
|---|---|
| **Frontend** | React 18 · Vite · Tailwind CSS · React Router · Axios · Socket.IO Client · Recharts · React Flow |
| **Backend** | Node.js · Express · MongoDB · Mongoose · Socket.IO · JWT · bcryptjs · PDFKit |
| **Outils** | Docker · Vitest · Supertest · Nodemon |

---

## Démarrage Rapide

### Option 1 — Docker Compose (recommandé)

```bash
git clone https://github.com/samirzoidac55/cyber-vigilance-system.git
cd cyber-vigilance-system
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |

### Option 2 — Développement local (Windows 11 / VS Code)

**Prérequis:** Node.js 20+, MongoDB (local ou Atlas), Git

```bash
# 1. Cloner le projet
git clone https://github.com/samirzoidac55/cyber-vigilance-system.git
cd cyber-vigilance-system

# 2. Configurer le backend
cd backend
cp .env.example .env
# Éditer .env avec vos valeurs
npm install

# 3. Peupler la base de données
npm run seed

# 4. Démarrer le backend
npm run dev

# 5. Dans un nouveau terminal — démarrer le frontend
cd ../frontend
npm install
npm run dev
```

---

## Comptes de Démonstration

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@cvs.dev | `Admin@2024!` |
| Analyste SOC 1 | analyst1@cvs.dev | `Analyst@2024!` |
| Analyste SOC 2 | analyst2@cvs.dev | `Analyst@2024!` |
| Viewer | viewer1@cvs.dev | `Viewer@2024!` |

---

## Architecture

```mermaid
graph TD
    Browser["🌐 Browser\nReact 18 + Vite\n:5173"]

    subgraph Backend["backend/ — Express :5000"]
        Routes["Routes /api/*"]
        Controllers["Controllers\nMVC pattern"]
        Services["Services\nAI · PDF · Simulator\nCorrelation"]
        Middleware["Middleware\nJWT · Roles · Rate limit"]
    end

    subgraph DB["Base de données"]
        Mongo[("MongoDB\n:27017")]
    end

    Browser -->|"HTTP/REST"| Routes
    Browser <-->|"WebSocket"| Backend
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Controllers --> Mongo
```

### Structure des fichiers

```
cyber-vigilance-system/
├── backend/
│   ├── config/        (db.js, config.js)
│   ├── controllers/   (12 contrôleurs MVC)
│   ├── models/        (8 modèles Mongoose)
│   ├── routes/        (12 fichiers de routes)
│   ├── middleware/    (auth, errorHandler, rateLimiter)
│   ├── services/      (AI, simulateur, PDF, corrélation)
│   ├── utils/         (tokens, asyncHandler, auditLogger)
│   ├── seeds/         (seed.js — données de démo)
│   └── server.js
├── frontend/
│   └── src/
│       ├── pages/     (17 pages)
│       ├── components/ (composants réutilisables)
│       ├── context/   (Auth, Socket, Notifications)
│       ├── layouts/   (MainLayout, AuthLayout)
│       ├── services/  (api.js — Axios)
│       └── utils/     (helpers)
├── docs/
├── docker-compose.yml
└── README.md
```

---

## Collections MongoDB

`users` · `alerts` · `incidents` · `comments` · `notifications` · `auditLogs` · `reports` · `settings`

---

## Rôles

| Rôle | Permissions |
|---|---|
| `ADMIN` | Accès total — utilisateurs, alertes, incidents, rapports, paramètres |
| `SOC_ANALYST` | Alertes, incidents, commentaires, rapports |
| `VIEWER` | Lecture seule — tableau de bord, alertes, incidents |

---

## Documentation

| Fichier | Contenu |
|---|---|
| [INSTALLATION.md](docs/INSTALLATION.md) | Guide d'installation détaillé |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture et décisions techniques |
| [API.md](docs/API.md) | Documentation des endpoints API |
| [DATABASE.md](docs/DATABASE.md) | Modèles de données et index |
| [CODE_EXPLANATION.md](docs/CODE_EXPLANATION.md) | Explications pédagogiques du code |
| [DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Guide de démonstration |

---

<div align="center">

*Projet académique — Toutes les données, alertes et incidents sont fictifs.*

Made with the MERN Stack · Génie Informatique

</div>
