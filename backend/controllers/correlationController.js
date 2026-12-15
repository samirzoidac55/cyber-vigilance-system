import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import { correlateAlerts, buildCorrelationGraph } from '../services/correlationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCorrelations = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const alerts = await Alert.find({ status: 'NEW', createdAt: { $gte: since } }).lean();
  const { groups, totalCorrelated } = correlateAlerts(alerts);
  const graph = buildCorrelationGraph(groups);
  res.json({
    success: true,
    data: { groups, graph, totalCorrelated, totalAlerts: alerts.length },
  });
});

export const createIncidentFromGroup = asyncHandler(async (req, res) => {
  const { alertIds, title, severity, assignedTo } = req.body;
  const slaDeadline = new Date(Date.now() + 8 * 60 * 60 * 1000);

  const incident = await Incident.create({
    title: title || `Incident corrélé — ${alertIds.length} alertes`,
    description: `Incident créé automatiquement depuis ${alertIds.length} alertes corrélées`,
    severity: severity || 'HIGH',
    priority: 'P2',
    assignedTo,
    createdBy: req.user.id,
    relatedAlerts: alertIds,
    slaDeadline,
    timeline: [
      {
        action: 'Incident créé par corrélation',
        userId: req.user.id,
        userName: req.user.name,
      },
    ],
  });

  await Alert.updateMany(
    { _id: { $in: alertIds } },
    { relatedIncident: incident._id, status: 'IN_PROGRESS' }
  );

  res.status(201).json({ success: true, data: incident });
});
