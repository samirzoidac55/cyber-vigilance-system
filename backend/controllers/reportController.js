import Report from '../models/Report.js';
import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import { generateIncidentReport, generateDailyReport } from '../services/pdfService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getReports = asyncHandler(async (req, res) => {
  const reports = await Report.find().populate('generatedBy', 'name').sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, data: reports });
});

export const generateReport = asyncHandler(async (req, res) => {
  const { type, incidentId, period } = req.body;

  // normalize type to enum value
  const TYPE_MAP = { daily: 'DAILY', weekly: 'WEEKLY', incident: 'INCIDENT', analyst: 'ANALYST_ACTIVITY' };
  const reportType = TYPE_MAP[type] || type || 'DAILY';

  const dateFrom = period?.from ? new Date(period.from) : new Date(Date.now() - 86400000 * 7);
  const dateTo = period?.to ? new Date(period.to) : new Date();

  let pdfBuffer, title;

  if (reportType === 'INCIDENT' && incidentId) {
    const incident = await Incident.findById(incidentId).populate('assignedTo', 'name').populate('relatedAlerts');
    if (!incident) {
      res.status(404);
      throw new Error('Incident non trouvé');
    }
    pdfBuffer = await generateIncidentReport(incident, []);
    title = `Rapport Incident ${incident.incidentRef}`;
  } else {
    const dateFilter = { createdAt: { $gte: dateFrom, $lte: dateTo } };
    const [totalAlerts, criticalAlerts, openIncidents, resolvedIncidents, recentAlerts] = await Promise.all([
      Alert.countDocuments(dateFilter),
      Alert.countDocuments({ ...dateFilter, severity: 'CRITICAL' }),
      Incident.countDocuments({ status: { $nin: ['RESOLVED', 'CLOSED'] } }),
      Incident.countDocuments({ status: { $in: ['RESOLVED', 'CLOSED'] } }),
      Alert.find(dateFilter).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    const summary = { totalAlerts, criticalAlerts, openIncidents, resolvedIncidents };
    pdfBuffer = await generateDailyReport(summary, recentAlerts);
    title = reportType === 'WEEKLY' ? 'Rapport SOC Hebdomadaire' : 'Rapport SOC Quotidien';
  }

  await Report.create({
    title,
    type: reportType,
    generatedBy: req.user.id,
    generatedByName: req.user.name,
    period: { from: dateFrom, to: dateTo },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=rapport-cvs-${Date.now()}.pdf`);
  res.send(pdfBuffer);
});
