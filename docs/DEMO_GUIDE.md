# Guide de Démonstration — Cyber Vigilance System

Ce guide décrit le scénario de démonstration recommandé pour présenter le projet au jury.

---

## Données de démo

Après `npm run seed` (ou `docker exec cvs-backend node seeds/seed.js`), la base contient :
- 7 utilisateurs (1 ADMIN, 4 SOC_ANALYST, 2 VIEWER)
- 500 alertes sur les 30 derniers jours
- 30 incidents (différents statuts)
- 100+ commentaires sur les incidents
- Notifications et journaux d'audit

---

## Comptes

| Compte | Email | Mot de passe | Accès |
|---|---|---|---|
| Administrateur | admin@cvs.dev | `Admin@2024!` | Tout |
| Analyste SOC | analyst1@cvs.dev | `Analyst@2024!` | Alertes, incidents, rapports |
| Observateur | viewer1@cvs.dev | `Viewer@2024!` | Lecture seule |

---

## Scénario de démonstration (20 minutes)

### Phase 1 — Connexion et tableau de bord (3 min)

1. Ouvrir http://localhost:5173
2. Se connecter avec **admin@cvs.dev**
3. Observer le tableau de bord :
   - 6 métriques en temps réel (total alertes, critiques, incidents ouverts...)
   - Graphique barres : alertes par sévérité
   - Graphique ligne : évolution sur 7 jours
   - Graphique camembert : répartition par catégorie
   - Tableau des 5 alertes les plus récentes

**Point pédagogique :** Montrer que les données viennent de 15 agrégations MongoDB en parallèle (Promise.all).

---

### Phase 2 — Simulateur d'événements (3 min)

1. Naviguer vers **Simulateur**
2. Cliquer **Démarrer** — le simulateur génère des alertes toutes les 15 secondes
3. Revenir au **Tableau de bord** — observer les nouveaux points sur le graphique
4. Observer la **bannière de notification** (cloche en haut) — badge incrémenté en temps réel

**Point pédagogique :** Socket.IO envoie l'événement `new_alert` depuis le backend vers tous les clients connectés sans rechargement de page.

---

### Phase 3 — Gestion des alertes (4 min)

1. Naviguer vers **Alertes**
2. Filtrer par sévérité = **CRITICAL**
3. Sélectionner 3 alertes → **Action en masse** → passer en `IN_PROGRESS`
4. Cliquer sur une alerte pour voir le **détail complet** (IP source/destination, hostname, timeline)
5. Dans la vue détail : cliquer **Analyse IA** — obtenir une explication et des recommandations

**Point pédagogique :** L'IA tente d'abord Ollama (LLM local), puis bascule sur des règles statiques si indisponible.

---

### Phase 4 — Gestion des incidents (4 min)

1. Naviguer vers **Incidents**
2. Créer un nouvel incident : titre "Campagne phishing détectée", priorité P1, sévérité CRITICAL
3. Dans le détail de l'incident : ajouter un commentaire dans la timeline
4. Naviguer vers **Tableau Kanban** — drag & drop l'incident de NEW vers INVESTIGATING

**Point pédagogique :** Le Kanban utilise l'API HTML5 Drag & Drop native et appelle PATCH /api/incidents/:id/status.

---

### Phase 5 — Corrélation d'alertes (2 min)

1. Naviguer vers **Corrélation**
2. Observer les groupes détectés (par hostname, username, catégorie)
3. Cliquer **Voir le graphe** — React Flow affiche un graphe nœuds/arêtes interactif
4. Cliquer **Créer un incident** à partir d'un groupe

**Point pédagogique :** L'algorithme group les alertes des dernières 24h par critères de similarité.

---

### Phase 6 — Rapports PDF (2 min)

1. Naviguer vers **Rapports**
2. Cliquer **Rapport quotidien** → télécharger le PDF
3. Ouvrir le PDF : en-tête CVS, statistiques, liste des alertes récentes

**Point pédagogique :** PDFKit génère le PDF côté serveur Node.js et l'envoie en tant que buffer binaire.

---

### Phase 7 — Administration (2 min)

1. Naviguer vers **Utilisateurs** (ADMIN uniquement)
2. Créer un nouvel analyste SOC
3. Naviguer vers **Journaux d'audit** — voir toutes les actions tracées (connexion, création d'alerte, etc.)

---

## Questions fréquentes du jury

**"Comment s'assure-t-on que seul l'admin peut créer des utilisateurs ?"**
→ Le middleware `authorize('ADMIN')` sur la route `/api/auth/users` renvoie 403 si le rôle JWT n'est pas ADMIN.

**"Que se passe-t-il si MongoDB est hors ligne ?"**
→ Le serveur Express démarre mais toutes les requêtes DB retournent une erreur 500 capturée par `asyncHandler → errorHandler`.

**"L'IA est-elle vraiment intelligente ?"**
→ Si Ollama est installé localement avec llama3.2, oui. Sinon, le fallback retourne une analyse déterministe basée sur la catégorie et la sévérité de l'alerte.

**"Pourquoi JavaScript et pas TypeScript ?"**
→ Choix pédagogique : JS pur est plus lisible pour montrer les concepts MERN sans couche de compilation supplémentaire.

**"Comment le temps réel fonctionne-t-il sans rechargement ?"**
→ Socket.IO maintient une connexion WebSocket persistante. Le backend émet des événements (`new_alert`, `new_incident`), le frontend les reçoit dans des listeners React et met à jour le state.
