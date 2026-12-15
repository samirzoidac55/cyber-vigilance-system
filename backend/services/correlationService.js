// Groups alerts by shared hostname, username, or category to surface related events

// Correlate a list of alerts and return groupings with suggested incident titles
export const correlateAlerts = (alerts) => {
  const groups = [];
  const processed = new Set();

  // --- Group by hostname ---
  const byHostname = {};
  alerts.forEach((a) => {
    if (a.hostname) {
      if (!byHostname[a.hostname]) byHostname[a.hostname] = [];
      byHostname[a.hostname].push(a);
    }
  });

  Object.entries(byHostname).forEach(([hostname, groupAlerts]) => {
    if (groupAlerts.length >= 2) {
      const ids = groupAlerts.map((a) => a._id.toString());
      const alreadyGrouped = ids.some((id) => processed.has(id));
      if (!alreadyGrouped) {
        ids.forEach((id) => processed.add(id));
        groups.push({
          id: `grp-host-${hostname}`,
          type: 'hostname',
          label: `Hôte commun: ${hostname}`,
          alerts: groupAlerts,
          suggestedIncidentTitle: `Incident multi-alertes sur ${hostname}`,
        });
      }
    }
  });

  // --- Group by username ---
  const byUsername = {};
  alerts.forEach((a) => {
    if (a.username) {
      if (!byUsername[a.username]) byUsername[a.username] = [];
      byUsername[a.username].push(a);
    }
  });

  Object.entries(byUsername).forEach(([username, groupAlerts]) => {
    if (groupAlerts.length >= 2) {
      const ids = groupAlerts.map((a) => a._id.toString());
      const alreadyGrouped = ids.some((id) => processed.has(id));
      if (!alreadyGrouped) {
        ids.forEach((id) => processed.add(id));
        groups.push({
          id: `grp-user-${username}`,
          type: 'username',
          label: `Utilisateur commun: ${username}`,
          alerts: groupAlerts,
          suggestedIncidentTitle: `Activité suspecte du compte ${username}`,
        });
      }
    }
  });

  // --- Group by category (requires at least 3 alerts) ---
  const byCategory = {};
  alerts.forEach((a) => {
    if (!byCategory[a.category]) byCategory[a.category] = [];
    byCategory[a.category].push(a);
  });

  Object.entries(byCategory).forEach(([category, groupAlerts]) => {
    if (groupAlerts.length >= 3) {
      const ids = groupAlerts.map((a) => a._id.toString());
      const ungrouped = ids.filter((id) => !processed.has(id));
      if (ungrouped.length >= 2) {
        ungrouped.forEach((id) => processed.add(id));
        const ungroupedAlerts = groupAlerts.filter((a) =>
          ungrouped.includes(a._id.toString())
        );
        groups.push({
          id: `grp-cat-${category}`,
          type: 'category',
          label: `Catégorie: ${category}`,
          alerts: ungroupedAlerts,
          suggestedIncidentTitle: `Vague d'alertes ${category} détectée`,
        });
      }
    }
  });

  return { groups, totalCorrelated: processed.size };
};

// Build React Flow-compatible node/edge graph from correlation groups
export const buildCorrelationGraph = (groups) => {
  const nodes = [];
  const edges = [];

  const nodeX = 100;

  groups.forEach((group, gi) => {
    const groupNodeId = group.id;

    // Group node — represents the correlation cluster
    nodes.push({
      id: groupNodeId,
      type: 'group',
      position: { x: nodeX + gi * 300, y: 50 },
      data: {
        label: group.label,
        type: group.type,
        alertCount: group.alerts.length,
      },
    });

    // Individual alert nodes connected to the group
    group.alerts.forEach((alert, ai) => {
      const alertNodeId = `alert-${alert._id}`;
      nodes.push({
        id: alertNodeId,
        type: 'alert',
        position: {
          x: nodeX + gi * 300 + (ai - group.alerts.length / 2) * 150,
          y: 200,
        },
        data: {
          label:
            alert.title.substring(0, 30) + (alert.title.length > 30 ? '...' : ''),
          severity: alert.severity,
          alertId: alert.alertId,
          id: alert._id,
        },
      });

      edges.push({
        id: `edge-${groupNodeId}-${alertNodeId}`,
        source: groupNodeId,
        target: alertNodeId,
        type: 'smoothstep',
      });
    });
  });

  return { nodes, edges };
};
