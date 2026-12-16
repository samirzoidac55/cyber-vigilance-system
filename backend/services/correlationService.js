// Regroupe les alertes récentes par hostname ou username commun

export const correlateAlerts = (alerts) => {
  const groups = [];
  const processed = new Set();

  // groupe par hostname (au moins 2 alertes sur le même hôte)
  const byHostname = {};
  alerts.forEach(a => {
    if (a.hostname) {
      byHostname[a.hostname] = byHostname[a.hostname] || [];
      byHostname[a.hostname].push(a);
    }
  });

  for (const [hostname, group] of Object.entries(byHostname)) {
    if (group.length >= 2) {
      group.forEach(a => processed.add(a._id.toString()));
      groups.push({
        id: `grp-${hostname}`,
        type: 'hostname',
        label: `Hôte: ${hostname}`,
        alerts: group,
        suggestedIncidentTitle: `Incidents multiples sur ${hostname}`,
      });
    }
  }

  // groupe par username (alertes pas déjà groupées)
  const byUsername = {};
  alerts.forEach(a => {
    if (a.username && !processed.has(a._id.toString())) {
      byUsername[a.username] = byUsername[a.username] || [];
      byUsername[a.username].push(a);
    }
  });

  for (const [username, group] of Object.entries(byUsername)) {
    if (group.length >= 2) {
      group.forEach(a => processed.add(a._id.toString()));
      groups.push({
        id: `grp-user-${username}`,
        type: 'username',
        label: `Utilisateur: ${username}`,
        alerts: group,
        suggestedIncidentTitle: `Activité suspecte du compte ${username}`,
      });
    }
  }

  return { groups, totalCorrelated: processed.size };
};

export const buildCorrelationGraph = (groups) => {
  const nodes = [];
  const edges = [];

  groups.forEach(group => {
    // noeud central du groupe
    nodes.push({ id: group.id, data: { label: group.label, type: group.type }, type: 'group', position: { x: 0, y: 0 } });

    group.alerts.forEach(alert => {
      const nodeId = alert._id.toString();
      nodes.push({ id: nodeId, data: { label: alert.title, severity: alert.severity }, type: 'alert', position: { x: 0, y: 0 } });
      edges.push({ id: `${group.id}-${nodeId}`, source: group.id, target: nodeId });
    });
  });

  return { nodes, edges };
};
