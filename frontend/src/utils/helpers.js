export const SEVERITY_COLORS = {
  CRITICAL: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-500' },
  HIGH: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30', dot: 'bg-orange-500' },
  MEDIUM: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', dot: 'bg-yellow-500' },
  LOW: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30', dot: 'bg-blue-500' },
  INFORMATIONAL: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30', dot: 'bg-gray-500' },
};

export const STATUS_COLORS = {
  NEW: { bg: 'bg-blue-500/20', text: 'text-blue-400' },
  IN_PROGRESS: { bg: 'bg-yellow-500/20', text: 'text-yellow-400' },
  RESOLVED: { bg: 'bg-green-500/20', text: 'text-green-400' },
  FALSE_POSITIVE: { bg: 'bg-gray-500/20', text: 'text-gray-400' },
  INVESTIGATING: { bg: 'bg-purple-500/20', text: 'text-purple-400' },
  CONTAINED: { bg: 'bg-orange-500/20', text: 'text-orange-400' },
  CLOSED: { bg: 'bg-green-500/20', text: 'text-green-400' },
};

export const SEVERITY_LABELS = {
  CRITICAL: 'Critique',
  HIGH: 'Élevée',
  MEDIUM: 'Moyenne',
  LOW: 'Faible',
  INFORMATIONAL: 'Info',
};

export const STATUS_LABELS = {
  NEW: 'Nouveau',
  IN_PROGRESS: 'En cours',
  RESOLVED: 'Résolu',
  FALSE_POSITIVE: 'Faux positif',
  INVESTIGATING: 'Investigation',
  CONTAINED: 'Contenu',
  CLOSED: 'Fermé',
};

export const PRIORITY_COLORS = {
  P1: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'P1 - Critique' },
  P2: { bg: 'bg-orange-500/20', text: 'text-orange-400', label: 'P2 - Élevée' },
  P3: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: 'P3 - Moyenne' },
  P4: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: 'P4 - Faible' },
};

export const ROLE_LABELS = {
  ADMIN: 'Administrateur',
  SOC_ANALYST: 'Analyste SOC',
  INCIDENT_MANAGER: 'Gestionnaire d\'incidents',
  VIEWER: 'Observateur',
};

export const ROLE_COLORS = {
  ADMIN: { bg: 'bg-purple-500/20', text: 'text-purple-400' },
  SOC_ANALYST: { bg: 'bg-blue-500/20', text: 'text-blue-400' },
  INCIDENT_MANAGER: { bg: 'bg-cyan-500/20', text: 'text-cyan-400' },
  VIEWER: { bg: 'bg-gray-500/20', text: 'text-gray-400' },
};

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatDateShort = (date) =>
  new Date(date).toLocaleDateString('fr-FR', { month: 'short', day: '2-digit' });

export const timeAgo = (date) => {
  const diff = Date.now() - new Date(date);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Il y a ${hrs}h`;
  return `Il y a ${Math.floor(hrs / 24)}j`;
};

export const getInitials = (name = '') =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

// strip HTML tags from user input before sending to API (fix XSS stocké)
export const sanitizeInput = (str = '') =>
  str.replace(/<[^>]*>/g, '').replace(/javascript:/gi, '').trim();
