/**
 * CVS Seed Script
 * Usage:
 *   node seeds/seed.js          — seed without resetting existing data
 *   node seeds/seed.js --reset  — drop all collections first
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '../.env') });

// ── Models ─────────────────────────────────────────────────────────────────
import User from '../models/User.js';
import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

// ── Helpers ─────────────────────────────────────────────────────────────────

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickN(arr, n) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Returns a random Date in the last `days` days */
function recentDate(days = 30) {
  const now = Date.now();
  const offset = Math.random() * days * 24 * 60 * 60 * 1000;
  return new Date(now - offset);
}

// ── Static data pools ───────────────────────────────────────────────────────

const CATEGORIES = [
  'Malware',
  'Phishing',
  'Intrusion',
  'DDoS',
  'Ransomware',
  'Insider Threat',
  'Data Exfiltration',
  'Vulnerability',
  'Other',
];

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'];
const ALERT_STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'FALSE_POSITIVE'];
const INCIDENT_STATUSES = ['NEW', 'INVESTIGATING', 'CONTAINED', 'RESOLVED', 'CLOSED'];
const PRIORITIES = ['P1', 'P2', 'P3', 'P4'];

const HOSTNAMES = [
  'WS-FINANCE-01', 'WS-FINANCE-02', 'WS-HR-01', 'WS-DEV-03', 'WS-DEV-07',
  'SRV-WEB-01', 'SRV-DB-01', 'SRV-MAIL-01', 'SRV-BACKUP-01', 'SRV-AD-01',
  'FW-EDGE-01', 'SW-CORE-01', 'VPN-GW-01', 'DMZ-PROXY-01', 'NAS-STORE-01',
];

const USERNAMES = [
  'jdupont', 'mmartin', 'pleblanc', 'aberger', 'cmoreau',
  'fgarcia', 'lmercier', 'nsimon', 'odavid', 'rbernard',
  'sadmin', 'tmonitor', 'uguest', 'vsystem', 'wservice',
];

const SOURCE_IPS = [
  '192.168.1.', '10.0.0.', '172.16.0.', '192.168.100.',
  '45.33.32.', '185.220.101.', '91.108.4.', '8.8.8.',
];

function randomIp(prefix) {
  return prefix + randInt(1, 254);
}

const ALERT_TEMPLATES = [
  { category: 'Malware', titles: ['Détection de trojan sur poste', 'Exécution de code malveillant', 'Comportement de ransomware détecté', 'Fichier malveillant en quarantaine', 'Communication C&C suspecte'] },
  { category: 'Phishing', titles: ['Email de phishing détecté', 'Tentative de spear-phishing ciblée', 'URL de phishing cliquée', 'Collecte de credentials via phishing', 'Phishing simulé déclenché'] },
  { category: 'Intrusion', titles: ['Tentative de brute-force SSH', 'Scan de ports détecté', 'Accès non autorisé au serveur', 'Tentative d\'exploitation RDP', 'Intrusion réseau détectée'] },
  { category: 'DDoS', titles: ['Attaque DDoS volumétrique', 'Flood SYN détecté', 'Amplification UDP observée', 'Saturation bande passante', 'Attaque DDoS applicatif L7'] },
  { category: 'Ransomware', titles: ['Chiffrement massif de fichiers', 'Extension .locked détectée', 'Note de rançon trouvée', 'Processus de chiffrement actif', 'Sauvegarde supprimée par malware'] },
  { category: 'Insider Threat', titles: ['Accès suspect hors heures bureau', 'Exfiltration par USB détectée', 'Téléchargement massif de données', 'Accès à des dossiers sensibles', 'Utilisateur avec privilèges excessifs'] },
  { category: 'Data Exfiltration', titles: ['Transfert de données vers cloud non autorisé', 'Email avec PJ volumineuse suspecte', 'Exfiltration via DNS tunneling', 'Copie de base de données détectée', 'Upload FTP suspect vers IP externe'] },
  { category: 'Vulnerability', titles: ['CVE critique non patché détecté', 'Service vulnérable exposé', 'Version logicielle obsolète', 'Configuration TLS faible', 'Injection SQL tentée'] },
  { category: 'Other', titles: ['Activité réseau anormale', 'Connexion inhabituelle détectée', 'Anomalie dans les logs système', 'Tentative d\'escalade de privilèges', 'Comportement utilisateur déviant'] },
];

const DESCRIPTIONS = [
  'Une activité suspecte a été détectée sur le système cible. Une analyse approfondie est recommandée.',
  'Le système de détection a identifié un comportement anormal correspondant à ce vecteur d\'attaque.',
  'Des indicateurs de compromission (IoC) ont été identifiés sur cet actif. Isolement recommandé.',
  'L\'analyse heuristique a déclenché une alerte de niveau élevé pour cet événement de sécurité.',
  'Le flux réseau présente des caractéristiques correspondant à une tentative d\'attaque connue.',
  'Des signatures malveillantes ont été détectées dans les fichiers analysés par le moteur AV.',
  'L\'activité enregistrée dépasse les seuils de comportement normal définis dans les règles SIEM.',
  'Une corrélation entre plusieurs événements de basse sévérité suggère une attaque coordonnée.',
  'Les logs système indiquent une tentative d\'accès à des ressources non autorisées.',
  'Des indicateurs de mouvement latéral ont été observés sur le segment réseau affecté.',
];

const COMMENT_TEXTS = [
  'Analyse en cours. Les premiers éléments pointent vers une compromission externe.',
  'J\'ai isolé le poste du réseau. En attente de l\'analyse forensique complète.',
  'L\'utilisateur a été contacté. Il confirme ne pas être à l\'origine de cette activité.',
  'Faux positif confirmé. La règle de détection sera affinée.',
  'Les logs réseau ont été exportés pour analyse approfondie.',
  'Patch appliqué sur le système concerné. Surveillance renforcée activée.',
  'Coordination avec l\'équipe réseau pour le blocage de l\'IP source.',
  'Ticket d\'escalade ouvert vers l\'équipe Threat Intelligence.',
  'Résolution confirmée. L\'incident est clôturé après 48h de surveillance.',
  'Le vecteur d\'attaque initial a été identifié : spear-phishing ciblant la direction.',
  'Sauvegarde vérifiée. Restauration effectuée sur les fichiers impactés.',
  'Mise à jour des règles SIEM pour détecter ce nouveau pattern d\'attaque.',
  'Formation de sensibilisation programmée pour les utilisateurs concernés.',
  'L\'analyse de la mémoire RAM confirme la présence d\'un payload en mémoire.',
  'Blocage de l\'exécutable en quarantaine. Hash soumis à VirusTotal.',
  'Rapport d\'incident préliminaire envoyé à la direction.',
  'Coordination CERT nationale initiée pour ce vecteur d\'attaque.',
  'Revue des accès privilégiés en cours pour détecter d\'autres compromissions.',
  'Analyse comportementale UEBA montre une anomalie depuis 3 jours.',
  'Indicateurs partagés avec les partenaires ISAC du secteur.',
];

const RESOLUTION_SUMMARIES = [
  'Le système a été restauré depuis la sauvegarde. Les correctifs de sécurité ont été appliqués et les règles de détection mises à jour.',
  'Faux positif confirmé après analyse approfondie. La règle SIEM a été affinée pour éviter les récidives.',
  'L\'attaquant a été bloqué au niveau du pare-feu. Aucune donnée exfiltrée. Surveillance renforcée mise en place.',
  'L\'utilisateur compromis a été désactivé. Réinitialisation complète du poste effectuée. Mot de passe réinitialisé.',
  'La vulnérabilité a été patchée en urgence. Scan de conformité post-patch validé.',
  'L\'incident a été confiné en moins de 4 heures. Impact limité à un seul segment réseau.',
  'Coordination avec les autorités compétentes pour les aspects légaux. Preuves forensiques conservées.',
];

const AUDIT_ACTIONS = [
  'LOGIN', 'LOGOUT', 'ALERT_CREATED', 'ALERT_UPDATED', 'INCIDENT_CREATED',
  'INCIDENT_UPDATED', 'INCIDENT_CLOSED', 'REPORT_GENERATED', 'SETTINGS_UPDATED',
];

const IPS_FOR_AUDIT = [
  '192.168.1.100', '192.168.1.101', '10.0.0.50', '172.16.0.20',
  '192.168.100.5', '127.0.0.1',
];

// ── Connect ──────────────────────────────────────────────────────────────────

async function connect() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/cyber-vigilance';
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB: ${uri}`);
}

// ── Reset ───────────────────────────────────────────────────────────────────

async function resetCollections() {
  console.log('Resetting collections...');
  await Promise.all([
    User.deleteMany({}),
    Alert.deleteMany({}),
    Incident.deleteMany({}),
    Comment.deleteMany({}),
    Notification.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
  console.log('All collections cleared.');
}

// ── Seed Users ───────────────────────────────────────────────────────────────

async function seedUsers() {
  console.log('Seeding users...');

  const usersData = [
    { name: 'Administrateur CVS', email: 'admin@cvs.dev', password: 'Admin@2024!', role: 'ADMIN', department: 'Direction Sécurité' },
    { name: 'Ahmed Benali', email: 'analyst1@cvs.dev', password: 'Analyst@2024!', role: 'SOC_ANALYST', department: 'SOC N1' },
    { name: 'Sophie Moreau', email: 'analyst2@cvs.dev', password: 'Analyst@2024!', role: 'SOC_ANALYST', department: 'SOC N2' },
    { name: 'Karim Ziani', email: 'analyst3@cvs.dev', password: 'Analyst@2024!', role: 'SOC_ANALYST', department: 'SOC N1' },
    { name: 'Isabelle Petit', email: 'analyst4@cvs.dev', password: 'Analyst@2024!', role: 'SOC_ANALYST', department: 'Threat Intelligence' },
    { name: 'Marc Durand', email: 'viewer1@cvs.dev', password: 'Viewer@2024!', role: 'VIEWER', department: 'Audit Interne' },
    { name: 'Claire Leclerc', email: 'viewer2@cvs.dev', password: 'Viewer@2024!', role: 'VIEWER', department: 'Conformité' },
  ];

  const salt = await bcrypt.genSalt(10);
  const users = [];

  for (const u of usersData) {
    const hashed = await bcrypt.hash(u.password, salt);
    users.push({
      name: u.name,
      email: u.email,
      password: hashed,
      role: u.role,
      department: u.department,
      isActive: true,
      lastLogin: recentDate(10),
    });
  }

  const created = await User.insertMany(users);
  console.log(`  Created ${created.length} users.`);
  return created;
}

// ── Seed Alerts ──────────────────────────────────────────────────────────────

async function seedAlerts(analysts) {
  console.log('Seeding 500 alerts...');

  const alerts = [];
  let counter = 1;

  for (let i = 0; i < 500; i++) {
    const template = pick(ALERT_TEMPLATES);
    const title = pick(template.titles);
    const severity = pick(SEVERITIES);
    const status = pick(ALERT_STATUSES);
    const srcPrefix = pick(SOURCE_IPS);
    const dstPrefix = pick(['192.168.1.', '10.0.0.', '172.16.0.']);
    const created = recentDate(30);

    alerts.push({
      alertId: `CVS-${Date.now()}-${String(counter).padStart(4, '0')}`,
      title,
      description: pick(DESCRIPTIONS),
      category: template.category,
      severity,
      status,
      sourceIp: randomIp(srcPrefix),
      destinationIp: randomIp(dstPrefix),
      hostname: pick(HOSTNAMES),
      username: pick(USERNAMES),
      assignedTo: status === 'IN_PROGRESS' ? pick(analysts)._id : null,
      notes: status === 'RESOLVED' ? 'Résolu après investigation.' : '',
      createdAt: created,
      updatedAt: created,
    });
    counter++;
    // Stagger alertId timestamps so they don't collide
    await new Promise((r) => setTimeout(r, 1));
  }

  const created = await Alert.insertMany(alerts);
  console.log(`  Created ${created.length} alerts.`);
  return created;
}

// ── Seed Incidents ───────────────────────────────────────────────────────────

async function seedIncidents(analysts, adminUser, alerts) {
  console.log('Seeding 30 incidents...');

  const SLA_HOURS = { P1: 4, P2: 8, P3: 24, P4: 72 };

  const incidents = [];
  const alertPool = [...alerts];

  const incidentTitles = [
    'Compromission de poste de travail Finance', 'Attaque ransomware sur serveur de fichiers',
    'Fuite de données clients détectée', 'Campagne de phishing ciblant les cadres',
    'Intrusion réseau via VPN compromis', 'Exfiltration de code source',
    'Déni de service sur infrastructure web', 'Insider threat — téléchargements suspects',
    'Exploitation CVE critique sur Apache', 'Mouvement latéral dans le réseau interne',
    'Cheval de Troie bancaire détecté', 'Compromission compte administrateur domaine',
    'Scan massif du réseau interne', 'Accès non autorisé à la base RH',
    'Malware persistant sur SRV-WEB-01', 'Supply chain attack via librairie NPM',
    'Cryptominer installé sur serveurs cloud', 'Brute-force Active Directory',
    'Exfiltration via canal DNS crypté', 'Vulnérabilité zero-day Exchange exploitée',
    'Accès suspect depuis pays étranger', 'Keylogger détecté sur poste direction',
    'Défacement du site web public', 'Compromission certificat SSL',
    'Attaque par injection SQL sur API', 'Spam massif depuis serveur mail interne',
    'Élévation de privilèges non autorisée', 'Chiffrement partiel de NAS',
    'Credential stuffing sur portail collaborateurs', 'Backdoor dans firmware réseau',
  ];

  for (let i = 0; i < 30; i++) {
    const priority = pick(PRIORITIES);
    const severity = pick(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
    const status = pick(INCIDENT_STATUSES);
    const analyst = pick(analysts);
    const creator = i % 5 === 0 ? adminUser : pick(analysts);
    const createdAt = recentDate(90);

    const slaHours = SLA_HOURS[priority];
    const slaDeadline = new Date(createdAt.getTime() + slaHours * 3600000);

    let resolvedAt = null;
    if (['RESOLVED', 'CLOSED'].includes(status)) {
      resolvedAt = new Date(createdAt.getTime() + randInt(60, slaHours * 2) * 60000);
    }

    // Pick 2-10 related alerts
    const count = randInt(2, 10);
    const relatedAlerts = pickN(alertPool, count).map((a) => a._id);

    const timeline = [
      {
        action: 'Incident créé',
        userId: creator._id,
        userName: creator.name,
        timestamp: createdAt,
        notes: `Priorité: ${priority}, SLA: ${slaHours}h`,
      },
    ];

    if (status !== 'NEW') {
      const investigateAt = new Date(createdAt.getTime() + randInt(10, 60) * 60000);
      timeline.push({
        action: 'Investigation démarrée',
        userId: analyst._id,
        userName: analyst.name,
        timestamp: investigateAt,
        notes: 'Analyse des logs et des artefacts en cours.',
      });
    }

    if (['CONTAINED', 'RESOLVED', 'CLOSED'].includes(status)) {
      const containAt = new Date(createdAt.getTime() + randInt(60, 240) * 60000);
      timeline.push({
        action: 'Menace contenue',
        userId: analyst._id,
        userName: analyst.name,
        timestamp: containAt,
        notes: 'Isolement du système effectué. Périmètre sécurisé.',
      });
    }

    if (['RESOLVED', 'CLOSED'].includes(status) && resolvedAt) {
      timeline.push({
        action: `Statut: CONTAINED → ${status}`,
        userId: analyst._id,
        userName: analyst.name,
        timestamp: resolvedAt,
        notes: pick(RESOLUTION_SUMMARIES),
      });
    }

    incidents.push({
      incidentRef: `INC-${Date.now()}-${String(i + 1).padStart(3, '0')}`,
      title: incidentTitles[i],
      description: `${pick(DESCRIPTIONS)} Cet incident a nécessité une coordination entre plusieurs équipes de sécurité.`,
      severity,
      priority,
      status,
      assignedTo: analyst._id,
      createdBy: creator._id,
      relatedAlerts,
      resolutionSummary: ['RESOLVED', 'CLOSED'].includes(status) ? pick(RESOLUTION_SUMMARIES) : '',
      resolvedAt,
      slaDeadline,
      timeline,
      tags: pickN(['phishing', 'malware', 'intrusion', 'insider', 'ddos', 'ransomware', 'apt', 'zero-day'], randInt(1, 3)),
      createdAt,
      updatedAt: resolvedAt || createdAt,
    });

    // Slight pause to avoid duplicate incidentRef
    await new Promise((r) => setTimeout(r, 2));
  }

  const created = await Incident.insertMany(incidents);
  console.log(`  Created ${created.length} incidents.`);
  return created;
}

// ── Seed Comments ────────────────────────────────────────────────────────────

async function seedComments(incidents, analysts) {
  console.log('Seeding 100 comments...');

  const comments = [];

  for (let i = 0; i < 100; i++) {
    const incident = pick(incidents);
    const author = pick(analysts);
    const createdAt = new Date(
      incident.createdAt.getTime() + randInt(10, 1440) * 60000
    );

    comments.push({
      incident: incident._id,
      author: author._id,
      authorName: author.name,
      content: pick(COMMENT_TEXTS),
      createdAt,
      updatedAt: createdAt,
    });
  }

  const created = await Comment.insertMany(comments);
  console.log(`  Created ${created.length} comments.`);
  return created;
}

// ── Seed Notifications ────────────────────────────────────────────────────────

async function seedNotifications(users, incidents) {
  console.log('Seeding notifications...');

  const analysts = users.filter((u) => u.role === 'SOC_ANALYST');
  const notifTypes = ['INCIDENT_ASSIGNED', 'STATUS_CHANGE', 'NEW_COMMENT', 'SLA_WARNING'];

  const notifications = [];

  for (let i = 0; i < 60; i++) {
    const recipient = pick(analysts);
    const incident = pick(incidents);
    const type = pick(notifTypes);
    const createdAt = recentDate(14);

    const msgMap = {
      INCIDENT_ASSIGNED: `L'incident ${incident.incidentRef} vous a été assigné`,
      STATUS_CHANGE: `${incident.incidentRef} a changé de statut`,
      NEW_COMMENT: `Nouveau commentaire sur ${incident.incidentRef}`,
      SLA_WARNING: `SLA en danger pour ${incident.incidentRef}`,
    };

    notifications.push({
      recipient: recipient._id,
      type,
      title: type.replace(/_/g, ' '),
      message: msgMap[type],
      isRead: Math.random() > 0.4,
      relatedIncident: incident._id,
      createdAt,
      updatedAt: createdAt,
    });
  }

  const created = await Notification.insertMany(notifications);
  console.log(`  Created ${created.length} notifications.`);
  return created;
}

// ── Seed Audit Logs ───────────────────────────────────────────────────────────

async function seedAuditLogs(users) {
  console.log('Seeding audit logs...');

  const logs = [];

  for (let i = 0; i < 200; i++) {
    const user = pick(users);
    const action = pick(AUDIT_ACTIONS);
    const createdAt = recentDate(30);

    const targetMap = {
      LOGIN: user.email,
      LOGOUT: user.email,
      ALERT_CREATED: `CVS-SEED-${randInt(1000, 9999)}`,
      ALERT_UPDATED: `CVS-SEED-${randInt(1000, 9999)}`,
      INCIDENT_CREATED: `INC-SEED-${randInt(100, 999)}`,
      INCIDENT_UPDATED: `INC-SEED-${randInt(100, 999)}`,
      INCIDENT_CLOSED: `INC-SEED-${randInt(100, 999)}`,
      REPORT_GENERATED: 'Rapport SOC Quotidien',
      SETTINGS_UPDATED: pick(['alert_threshold', 'sla_p1_hours', 'email_notifications', 'auto_assign']),
    };

    logs.push({
      userId: user._id,
      userName: user.name,
      action,
      target: targetMap[action] || '',
      details: '',
      ipAddress: pick(IPS_FOR_AUDIT),
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
      createdAt,
      updatedAt: createdAt,
    });
  }

  const created = await AuditLog.insertMany(logs);
  console.log(`  Created ${created.length} audit logs.`);
  return created;
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const isReset = process.argv.includes('--reset');

  try {
    await connect();

    if (isReset) {
      await resetCollections();
    }

    // Users
    const users = await seedUsers();
    const adminUser = users.find((u) => u.role === 'ADMIN');
    const analysts = users.filter((u) => u.role === 'SOC_ANALYST');

    // Alerts
    const alerts = await seedAlerts(analysts);

    // Incidents
    const incidents = await seedIncidents(analysts, adminUser, alerts);

    // Update related alerts with incidentRef back-link
    for (const inc of incidents) {
      if (inc.relatedAlerts && inc.relatedAlerts.length) {
        await Alert.updateMany(
          { _id: { $in: inc.relatedAlerts } },
          { relatedIncident: inc._id }
        );
      }
    }

    // Comments
    await seedComments(incidents, analysts);

    // Notifications
    await seedNotifications(users, incidents);

    // Audit logs
    await seedAuditLogs(users);

    console.log('\n=== Seed completed successfully! ===');
    console.log('\nDemo accounts:');
    console.log('  admin@cvs.dev       / Admin@2024!');
    console.log('  analyst1@cvs.dev    / Analyst@2024!');
    console.log('  analyst2@cvs.dev    / Analyst@2024!');
    console.log('  analyst3@cvs.dev    / Analyst@2024!');
    console.log('  analyst4@cvs.dev    / Analyst@2024!');
    console.log('  viewer1@cvs.dev     / Viewer@2024!');
    console.log('  viewer2@cvs.dev     / Viewer@2024!');
    console.log('');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

main();
