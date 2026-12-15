import { v4 as uuidv4 } from 'uuid';
import Alert from '../models/Alert.js';

// Fictional hostnames for realistic-looking events
const FICTIONAL_ASSETS = [
  'SRV-PROD-01', 'SRV-PROD-02', 'WS-DEV-42', 'WS-FIN-07', 'SRV-DB-PRIMARY',
  'SRV-WEB-01', 'SRV-MAIL-01', 'WS-HR-15', 'SRV-BACKUP-02', 'WS-MGMT-03',
  'SRV-AD-01', 'SRV-PROXY-01', 'WS-DEV-18', 'SRV-API-02', 'WS-EXEC-01',
  'SRV-MON-01', 'WS-SEC-04', 'SRV-FTP-01', 'WS-OPS-22', 'SRV-LOG-01',
];

// Fictional usernames for simulated events
const FICTIONAL_USERS = [
  'ahmed.benali', 'fatima.zahra', 'youssef.idrissi', 'nadia.chraibi', 'karim.tahiri',
  'sara.alami', 'omar.berrada', 'zineb.mansouri', 'hamza.lahlou', 'leila.bennis',
  'admin_local', 'svc_backup', 'svc_monitoring', 'svc_deploy', 'guest_temp',
  'it_support', 'db_admin', 'web_deploy', 'sec_audit', 'backup_svc',
];

// Private IP ranges for internal source IPs
const PRIVATE_IPS = [
  '192.168.1.', '192.168.10.', '10.0.1.', '10.0.2.', '172.16.0.',
];

// RFC 5737 documentation IPs for external/destination addresses
const DOC_IPS = [
  '198.51.100.', '203.0.113.', '192.0.2.',
];

const randomPrivateIp = () =>
  `${PRIVATE_IPS[Math.floor(Math.random() * PRIVATE_IPS.length)]}${Math.floor(Math.random() * 254) + 1}`;

const randomDocIp = () =>
  `${DOC_IPS[Math.floor(Math.random() * DOC_IPS.length)]}${Math.floor(Math.random() * 254) + 1}`;

const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Event templates with placeholders for dynamic data
const EVENT_TEMPLATES = [
  {
    title: 'Tentatives de connexion multiples échouées',
    description:
      "Détection de {count} tentatives de connexion échouées en moins de 5 minutes depuis l'IP {srcIp} vers {hostname}",
    category: 'Intrusion',
    severity: 'HIGH',
  },
  {
    title: 'Connexion suspecte détectée',
    description:
      'Connexion réussie depuis une localisation inhabituelle pour le compte {username}. IP source: {srcIp}',
    category: 'Intrusion',
    severity: 'MEDIUM',
  },
  {
    title: 'Activité inhabitulle du compte',
    description:
      "Accès à des ressources sensibles en dehors des heures de travail par {username} depuis {srcIp}",
    category: 'Insider Threat',
    severity: 'MEDIUM',
  },
  {
    title: 'Accès non autorisé tenté',
    description:
      "Tentative d'accès à des données confidentielles par {username} sur {hostname} bloquée par le contrôle d'accès",
    category: 'Intrusion',
    severity: 'HIGH',
  },
  {
    title: 'Alerte sécurité endpoint',
    description:
      "Comportement suspect détecté sur {hostname}: exécution de processus non autorisé associé à {username}",
    category: 'Malware',
    severity: 'HIGH',
  },
  {
    title: 'Activité réseau anormale',
    description:
      "Volume de trafic anormal détecté: {count} paquets/sec depuis {srcIp} vers {dstIp}. Possible attaque DDoS",
    category: 'DDoS',
    severity: 'CRITICAL',
  },
  {
    title: 'Fichier suspect détecté',
    description:
      "Exécution d'un fichier suspect détectée sur {hostname} par {username}. Hash non reconnu dans la base de signatures",
    category: 'Malware',
    severity: 'CRITICAL',
  },
  {
    title: 'Changement de permissions de compte',
    description:
      "Modification des droits d'administration pour le compte {username} effectuée depuis {srcIp}",
    category: 'Insider Threat',
    severity: 'LOW',
  },
  {
    title: 'Scan de ports détecté',
    description:
      "Scan systématique des ports TCP depuis {srcIp} vers {dstIp}. {count} ports sondés en 30 secondes",
    category: 'Intrusion',
    severity: 'LOW',
  },
  {
    title: 'Exfiltration de données potentielle',
    description:
      "Transfert de volume anormal ({count} MB) vers une IP externe {dstIp} depuis {hostname} par {username}",
    category: 'Data Exfiltration',
    severity: 'CRITICAL',
  },
  {
    title: 'Tentative de phishing détectée',
    description:
      "Email de phishing intercepté destiné à {username}. URL malveillante: simulée pour {hostname}",
    category: 'Phishing',
    severity: 'HIGH',
  },
  {
    title: 'Alerte ransomware',
    description:
      "Comportement de chiffrement de fichiers détecté sur {hostname}. Processus initié par {username}",
    category: 'Ransomware',
    severity: 'CRITICAL',
  },
  {
    title: 'Vulnérabilité exploitée',
    description:
      "Tentative d'exploitation d'une vulnérabilité CVE sur {hostname} depuis {srcIp}",
    category: 'Vulnerability',
    severity: 'HIGH',
  },
  {
    title: 'Connexion depuis pays inhabituel',
    description:
      "Authentification réussie pour {username} depuis une adresse IP {srcIp} géolocalisée hors de la zone autorisée",
    category: 'Intrusion',
    severity: 'HIGH',
  },
  {
    title: "Élévation de privilèges détectée",
    description:
      "Le compte {username} a tenté une élévation de privilèges non autorisée sur {hostname}",
    category: 'Intrusion',
    severity: 'CRITICAL',
  },
];

// Simulator runtime state
const simulatorState = {
  isRunning: false,
  intervalId: null,
  frequency: 15000,
  totalGenerated: 0,
};

// Fill template placeholders with random values
const fillTemplate = (template) => {
  const srcIp = randomPrivateIp();
  const dstIp = randomDocIp();
  const hostname = randomItem(FICTIONAL_ASSETS);
  const username = randomItem(FICTIONAL_USERS);
  const count = Math.floor(Math.random() * 100) + 5;

  return {
    title: template.title,
    description: template.description
      .replace(/{srcIp}/g, srcIp)
      .replace(/{dstIp}/g, dstIp)
      .replace(/{hostname}/g, hostname)
      .replace(/{username}/g, username)
      .replace(/{count}/g, count),
    category: template.category,
    severity: template.severity,
    sourceIp: srcIp,
    destinationIp: dstIp,
    hostname,
    username,
  };
};

// Generate and persist one event in the database
export const generateEvent = async () => {
  const template = randomItem(EVENT_TEMPLATES);
  const data = fillTemplate(template);

  const alert = await Alert.create({
    ...data,
    alertId: `CVS-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    status: 'NEW',
  });

  simulatorState.totalGenerated += 1;
  return alert;
};

// Start the automatic event generator and broadcast via Socket.IO
export const startSimulation = (io, frequency = 15000) => {
  if (simulatorState.isRunning) return;

  simulatorState.isRunning = true;
  simulatorState.frequency = frequency;

  simulatorState.intervalId = setInterval(async () => {
    try {
      const alert = await generateEvent();
      io.emit('new_alert', alert);
    } catch (err) {
      console.error('Simulator error:', err.message);
    }
  }, frequency);

  console.log(`Event simulator started (every ${frequency}ms)`);
};

// Pause the simulator without resetting the counter
export const pauseSimulation = () => {
  if (simulatorState.intervalId) {
    clearInterval(simulatorState.intervalId);
    simulatorState.intervalId = null;
  }
  simulatorState.isRunning = false;
};

// Stop the simulator and reset the counter
export const stopSimulation = () => {
  pauseSimulation();
  simulatorState.totalGenerated = 0;
};

// Generate a single event on demand
export const generateSingleEvent = async (io) => {
  const alert = await generateEvent();
  if (io) io.emit('new_alert', alert);
  return alert;
};

export const getSimulatorStatus = () => ({ ...simulatorState });

export const setSimulatorFrequency = (ms) => {
  simulatorState.frequency = ms;
};
