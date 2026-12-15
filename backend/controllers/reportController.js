import Report from '../models/Report.js';
import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import Comment from '../models/Comment.js';
import { generateIncidentReport, generateDailyReport } from '../services/pdfService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

export const getReports = asyncHandler(async (req, res) => {
  const reports = await Report.find()
    .populate('generatedBy', 'name')
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, data: reports });
});

export const generateReport = asyncHandler(async (req, res) => {
  const { type, incidentId, period } = req.body;

  let pdfBuffer;
  let title;
  let summary = {};

  const dateFrom = period?.from ? new Date(period.from) : new Date(Date.now() - 86400000);
  const dateTo = period?.to ? new Date(period.to) : new Date();

  if (type === 'INCIDENT' && incidentId) {
    const incident = await Incident.findById(incidentId)
      .populate('assignedTo', 'name')
      .populate('relatedAlerts');
    if (!incident) {
      res.status(404);
      throw new Error('Incident non trouvé');
    }
    const comments = await Comment.find({ incident: incidentId });
    pdfBuffer = await generateIncidentReport(incident, comments);
    title = `Rapport Incident ${incident.incidentRef}`;
    summary = { incidentRef: incident.incidentRef, status: incident.status };
  } else {
    const dateFilter = { createdAt: { $gte: dateFrom, $lte: dateTo } };
    const [
      totalAlerts,
      criticalAlerts,
      openIncidents,
      resolvedIncidents,
      avgResResult,
      recentAlerts,
    ] = await Promise.all([
      Alert.countDocuments(dateFilter),
      Alert.countDocuments({ ...dateFilter, severity: 'CRITICAL' }),
      Incident.countDocuments({ ...dateFilter, status: { $in: ['NEW', 'INVESTIGATING'] } }),
      Incident.countDocuments({ ...dateFilter, status: { $in: ['RESOLVED', 'CLOSED'] } }),
      Incident.aggregate([
        { $match: { resolvedAt: { $exists: true } } },
        {
          $group: {
            _id: null,
            avg: {
              $avg: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000] },
            },
          },
        },
      ]),
      Alert.find(dateFilter).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    summary = {
      totalAlerts,
      criticalAlerts,
      openIncidents,
      resolvedIncidents,
      avgResolutionTime: Math.round(avgResResult[0]?.avg || 0),
    };
    pdfBuffer = await generateDailyReport(summary, recentAlerts);
    title = type === 'WEEKLY' ? 'Rapport SOC Hebdomadaire' : 'Rapport SOC Quotidien';
  }

  const report = await Report.create({
    title,
    type: type || 'DAILY',
    generatedBy: req.user.id,
    generatedByName: req.user.name,
    period: { from: dateFrom, to: dateTo },
    summary,
  });

  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'REPORT_GENERATED',
    target: title,
    ipAddress: req.ip,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=rapport-cvs-${Date.now()}.pdf`);
  res.send(pdfBuffer);
});

export const exportAlertsCsv = asyncHandler(async (req, res) => {
  const alerts = await Alert.find().sort({ createdAt: -1 }).limit(5000).lean();
  const headers =
    'ID,Titre,Catégorie,Sévérité,Statut,IP Source,IP Destination,Hostname,Utilisateur,Date\n';
  const rows = alerts
    .map((a) =>
      [
        a.alertId,
        `"${(a.title || '').replace(/"/g, '""')}"`,
        a.category,
        a.severity,
        a.status,
        a.sourceIp || '',
        a.destinationIp || '',
        a.hostname || '',
        a.username || '',
        new Date(a.createdAt).toISOString(),
      ].join(',')
    )
    .join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=alertes.csv');
  res.send(headers + rows);
});
