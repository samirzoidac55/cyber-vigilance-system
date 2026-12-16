import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const { range = '7d' } = req.query;

  const startDate = new Date();
  if (range === '24h') startDate.setHours(startDate.getHours() - 24);
  else if (range === '30d') startDate.setDate(startDate.getDate() - 30);
  else startDate.setDate(startDate.getDate() - 7); // défaut 7 jours

  const dateFilter = { createdAt: { $gte: startDate } };

  const [
    totalAlerts,
    criticalAlerts,
    openAlerts,
    openIncidents,
    resolvedIncidents,
    activeAnalysts,
    alertsBySeverity,
    alertsByCategory,
    alertsOverTime,
    recentAlerts,
  ] = await Promise.all([
    Alert.countDocuments(dateFilter),
    Alert.countDocuments({ ...dateFilter, severity: 'CRITICAL' }),
    Alert.countDocuments({ ...dateFilter, status: { $in: ['NEW', 'IN_PROGRESS'] } }),
    Incident.countDocuments({ status: { $in: ['NEW', 'INVESTIGATING', 'CONTAINED'] } }),
    Incident.countDocuments({ status: { $in: ['RESOLVED', 'CLOSED'] } }),
    User.countDocuments({ role: 'SOC_ANALYST', isActive: true }),
    Alert.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Alert.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Alert.aggregate([
      { $match: dateFilter },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Alert.find(dateFilter).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  res.json({
    success: true,
    data: {
      totalAlerts,
      criticalAlerts,
      openAlerts,
      openIncidents,
      resolvedIncidents,
      activeAnalysts,
      alertsBySeverity,
      alertsByCategory,
      alertsOverTime,
      recentAlerts,
    },
  });
});
