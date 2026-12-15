# CODE_EXPLANATION.md — Cyber Vigilance System

## Comment React communique avec Express

Le frontend utilise **Axios** (`frontend/src/services/api.js`) pour envoyer des requêtes HTTP vers le backend Express.

```
React Component → api.get('/alerts') → Axios → HTTP GET /api/alerts → Express Router → Controller → MongoDB → Response JSON → React re-render
```

**Exemple concret :**
```js
// Frontend (AlertsPage.jsx)
const res = await api.get('/alerts?severity=CRITICAL&page=1');
setAlerts(res.data.data);  // res.data = { success: true, data: [...] }

// Backend (alertController.js)
export const getAlerts = asyncHandler(async (req, res) => {
  const alerts = await Alert.find(filter).skip(skip).limit(limit);
  res.json({ success: true, data: alerts, meta: { total, page } });
});
```

Le proxy Vite (`vite.config.js`) redirige `/api` vers `http://localhost:5000` en développement pour éviter les problèmes CORS.

---

## Comment Express communique avec MongoDB

Via **Mongoose**, un ODM (Object Document Mapper) qui traduit les objets JavaScript en documents MongoDB.

```
Controller → Alert.find(filter) → Mongoose → MongoDB Query → Documents → JavaScript Objects
```

**Exemple de modèle Mongoose :**
```js
// models/Alert.js
const AlertSchema = new mongoose.Schema({
  title: { type: String, required: true },
  severity: { type: String, enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] },
}, { timestamps: true });  // Ajoute automatiquement createdAt et updatedAt

export default mongoose.model('Alert', AlertSchema);
```

**Connexion :**
```js
// config/db.js
await mongoose.connect(process.env.MONGODB_URI);
```

---

## Comment l'authentification JWT fonctionne

**JWT = JSON Web Token** — un token signé qui prouve l'identité de l'utilisateur.

### Flux de connexion :
```
1. POST /api/auth/login { email, password }
2. Backend vérifie le mot de passe avec bcrypt.compare()
3. Si correct → génère un accessToken (7j) + refreshToken (30j)
4. Frontend stocke les tokens dans localStorage
5. Chaque requête suivante envoie : Authorization: Bearer <token>
6. Middleware protect() vérifie le token avec jwt.verify()
```

```js
// utils/generateToken.js
export const generateAccessToken = (userId, role) =>
  jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// middleware/auth.js
export const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  const decoded = jwt.verify(token, config.jwtSecret);  // { id, role }
  req.user = await User.findById(decoded.id);
  next();
};
```

---

## Comment les middlewares fonctionnent

Les middlewares sont des fonctions qui s'exécutent **entre** la réception de la requête et l'envoi de la réponse.

```
Request → helmet() → cors() → morgan() → protect() → authorize() → Controller → Response
```

```js
// Exemple de chaîne middleware dans une route
router.get('/users',
  protect,              // Vérifie le JWT
  authorize('ADMIN'),   // Vérifie le rôle
  getUsers              // Exécute la logique métier
);
```

**asyncHandler** évite les try/catch répétitifs :
```js
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);  // Passe les erreurs au errorHandler
```

---

## Comment les opérations CRUD fonctionnent

**CRUD = Create, Read, Update, Delete** — les 4 opérations de base.

| Opération | HTTP | Mongoose |
|-----------|------|----------|
| Create | POST | `Alert.create(data)` |
| Read | GET | `Alert.find()` / `Alert.findById(id)` |
| Update | PUT/PATCH | `Alert.findByIdAndUpdate(id, data, { new: true })` |
| Delete | DELETE | `Alert.findByIdAndDelete(id)` |

**Exemple complet :**
```js
// POST /api/alerts → createAlert()
const alert = await Alert.create(req.body);
res.status(201).json({ success: true, data: alert });

// GET /api/alerts/:id → getAlertById()
const alert = await Alert.findById(req.params.id);
if (!alert) { res.status(404); throw new Error('Alerte non trouvée'); }
```

---

## Comment les modèles Mongoose fonctionnent

Un schéma Mongoose définit la **structure** et les **règles de validation** des documents MongoDB.

```js
// models/Incident.js
const IncidentSchema = new mongoose.Schema({
  incidentRef: { type: String, unique: true, default: () => `INC-${Date.now()}` },
  severity: { type: String, enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'], index: true },
  relatedAlerts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Alert' }],  // Référence
  timeline: [{  // Sous-document
    action: String,
    userName: String,
    timestamp: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

// Virtual field — calculé, non stocké en DB
IncidentSchema.virtual('resolutionTimeMinutes').get(function() {
  if (!this.resolvedAt) return null;
  return Math.round((this.resolvedAt - this.createdAt) / 60000);
});
```

---

## Comment les agrégations MongoDB fonctionnent

Les **aggregation pipelines** permettent des calculs complexes directement en base.

```js
// Compter les alertes par sévérité — dashboardController.js
const alertsBySeverity = await Alert.aggregate([
  { $match: { createdAt: { $gte: startDate } } },  // Filtrer
  { $group: { _id: '$severity', count: { $sum: 1 } } },  // Grouper et compter
  { $sort: { count: -1 } }  // Trier
]);
// Résultat: [ { _id: 'CRITICAL', count: 45 }, { _id: 'HIGH', count: 120 }, ... ]
```

Recharts consomme ce tableau directement dans les graphiques du dashboard.

---

## Comment Socket.IO fonctionne

Socket.IO permet la **communication bidirectionnelle en temps réel** entre le serveur et les clients.

### Connexion :
```js
// server.js
const io = new Server(httpServer, { cors: { origin: 'http://localhost:5173' } });
io.on('connection', (socket) => {
  socket.on('join_room', (room) => socket.join(room));
});

// Depuis n'importe quel controller
req.app.get('io').emit('new_alert', alertData);  // Broadcast à tous les clients
```

### Frontend :
```js
// context/SocketContext.jsx
const socket = io('http://localhost:5000');
socket.on('new_alert', (alert) => {
  setAlerts(prev => [alert, ...prev]);  // Mise à jour temps réel sans rechargement
});
```

---

## Comment le simulateur d'événements fonctionne

Le simulateur génère des alertes synthétiques à intervalle régulier en Node.js.

```js
// services/eventSimulator.js
export const startSimulation = (io, frequency = 15000) => {
  simulatorState.intervalId = setInterval(async () => {
    const alert = await generateEvent();     // 1. Crée une alerte aléatoire en DB
    io.emit('new_alert', alert);             // 2. La diffuse à tous les clients
  }, frequency);                             // Ex: toutes les 15 secondes
};

const generateEvent = async () => {
  const template = randomItem(EVENT_TEMPLATES);  // Choisit un événement aléatoire
  const data = fillTemplate(template);            // Remplit avec IPs/hostnames fictifs
  return await Alert.create(data);                // Persiste en MongoDB
};
```

---

## Comment l'état frontend est géré

**React Context API** pour l'état global partagé entre composants.

```
App.jsx
├── AuthProvider      → user, login(), logout()
│   └── SocketProvider → socket, connected
│       └── NotificationProvider → unreadCount
│           └── MainLayout → Pages
```

```js
// N'importe quel composant peut accéder au contexte :
const { user } = useAuth();
const { socket } = useSocket();
const { unreadCount } = useNotifications();
```

**État local** (useState) pour les données d'une seule page (filtres, pagination, modals).

---

## 30 Questions Potentielles du Jury

1. **Qu'est-ce que le stack MERN ?** MongoDB, Express, React, Node.js — une combinaison full-stack JavaScript.
2. **Pourquoi JavaScript côté serveur ?** Node.js utilise le même langage que le frontend, simplifiant le développement.
3. **Comment MongoDB stocke les données ?** En documents BSON (JSON binaire) dans des collections, sans schéma fixe.
4. **Qu'est-ce qu'un JWT ?** Un token signé contenant les informations d'identité, sans état serveur.
5. **Pourquoi bcrypt pour les mots de passe ?** Il ajoute un salt aléatoire et est intentionnellement lent contre les attaques brute-force.
6. **Qu'est-ce qu'un middleware Express ?** Une fonction intermédiaire qui traite la requête avant le contrôleur.
7. **Comment Mongoose valide les données ?** Via les règles du schéma (required, enum, min, max) avant tout write MongoDB.
8. **Qu'est-ce qu'un aggregation pipeline MongoDB ?** Une série d'étapes ($match, $group, $sort) pour transformer des données.
9. **Pourquoi Socket.IO et pas WebSockets natifs ?** Socket.IO gère la reconnexion, les fallbacks et les rooms automatiquement.
10. **Comment fonctionne le CORS ?** Le serveur autorise explicitement les origines qui peuvent faire des requêtes cross-origin.
11. **Qu'est-ce que le rate limiting ?** Limiter le nombre de requêtes par IP pour prévenir les abus (5 tentatives login/15min).
12. **Comment React Router gère les routes protégées ?** Via un composant `ProtectedRoute` qui redirige si l'utilisateur n'est pas authentifié.
13. **Qu'est-ce qu'un Context React ?** Un mécanisme pour partager des données globales sans prop drilling.
14. **Comment Axios intercepte les requêtes ?** Via des interceptors qui ajoutent le token Bearer automatiquement à chaque requête.
15. **Qu'est-ce qu'un refresh token ?** Un token longue durée (30j) qui permet de regénérer un access token expiré sans reconnexion.
16. **Comment PDFKit génère un PDF ?** Il dessine textes, lignes et formes programmatiquement pour créer un document PDF binaire.
17. **Qu'est-ce qu'Ollama ?** Un serveur local d'IA qui fait tourner des modèles LLM comme llama3.2 sans cloud.
18. **Comment le fallback IA fonctionne ?** Si Ollama est indisponible (timeout), le service retourne une analyse basée sur des règles statiques.
19. **Qu'est-ce qu'un index MongoDB ?** Une structure de données qui accélère les requêtes en évitant un full scan de collection.
20. **Pourquoi Tailwind CSS ?** Classes utilitaires directement dans le HTML, pas besoin de fichiers CSS séparés.
21. **Comment React Flow crée le graphe de corrélation ?** Il reçoit un tableau de nodes et edges, et dessine un graphe interactif SVG.
22. **Qu'est-ce que le pattern MVC ?** Model-View-Controller — sépare la logique (Controller), les données (Model) et l'affichage (View).
23. **Comment l'asyncHandler évite les erreurs ?** Il wrapp les fonctions async et passe automatiquement les erreurs au errorHandler global.
24. **Qu'est-ce qu'un ObjectId MongoDB ?** Un identifiant unique de 12 octets généré automatiquement par MongoDB.
25. **Comment populate() fonctionne ?** Mongoose remplace les ObjectIds par les documents complets via une seconde requête MongoDB.
26. **Pourquoi helmet.js ?** Il configure des headers HTTP sécurisés (CSRF, XSS, clickjacking) automatiquement.
27. **Comment le seed peuple la base ?** Il crée 500 alertes, 30 incidents, 7 utilisateurs via Mongoose avec des données synthétiques réalistes.
28. **Qu'est-ce que Vite ?** Un bundler React ultra-rapide utilisant ES modules natifs en développement.
29. **Comment Docker Compose orchestre l'application ?** Il définit et démarre MongoDB, le backend et le frontend comme services isolés.
30. **Quelle est la différence entre JWT access et refresh token ?** L'access token est court (7j) pour l'API, le refresh token est long (30j) uniquement pour en regénérer un nouveau.
