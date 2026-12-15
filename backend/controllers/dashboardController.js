import Alert from '../models/Alert.js';
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const { range = '7d', dateFrom, dateTo } = req.query;

  let startDate = new Date();
  if (range === '24h') startDate.setHours(startDate.getHours() - 24);
  else if (range === '7d') startDate.setDate(startDate.getDate() - 7);
  else if (range === '30d') startDate.setDate(startDate.getDate() - 30);
  else if (range === 'custom' && dateFrom) startDate = new Date(dateFrom);

  const endDate = range === 'custom' && dateTo ? new Date(dateTo) : new Date();
  const dateFilter = { createdAt: { $gte: startDate, $lte: endDate } };

  const [
    totalAlerts,
    criticalAlerts,
    openAlerts,
    totalIncidents,
    openIncidents,
    resolvedIncidents,
    activeAnalysts,
    avgResolutionResult,
    alertsBySeverity,
    alertsByCategory,
    alertsOverTime,
    incidentsOverTime,
    topAssets,
    recentAlerts,
    analystWorkload,
  ] = await Promise.all([
    Alert.countDocuments(dateFilter),
    Alert.countDocuments({ ...dateFilter, severity: 'CRITICAL' }),
    Alert.countDocuments({ ...dateFilter, status: { $in: ['NEW', 'IN_PROGRESS'] } }),
    Incident.countDocuments(dateFilter),
    Incident.countDocuments({ ...dateFilter, status: { $in: ['NEW', 'INVESTIGATING', 'CONTAINED'] } }),
    Incident.countDocuments({ ...dateFilter, status: { $in: ['RESOLVED', 'CLOSED'] } }),
    User.countDocuments({ role: 'SOC_ANALYST', isActive: true }),
    Incident.aggregate([
      { $match: { resolvedAt: { $exists: true } } },
      {
        $group: {
          _id: null,
          avg: { $avg: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000] } },
        },
      },
    ]),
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
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Incident.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Alert.aggregate([
      { $match: { ...dateFilter, hostname: { $exists: true, $ne: '' } } },
      { $group: { _id: '$hostname', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Alert.find(dateFilter).sort({ createdAt: -1 }).limit(10).lean(),
    Incident.aggregate([
      { $match: { ...dateFilter, assignedTo: { $exists: true } } },
      { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'analyst' } },
      { $unwind: { path: '$analyst', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$analyst.name', 'Inconnu'] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      totalAlerts,
      criticalAlerts,
      openAlerts,
      totalIncidents,
      openIncidents,
      resolvedIncidents,
      activeAnalysts,
      avgResolutionTime: Math.round(avgResolutionResult[0]?.avg || 0),
      alertsBySeverity,
      alertsByCategory,
      alertsOverTime,
      incidentsOverTime,
      topAffectedAssets: topAssets,
      recentAlerts,
      analystWorkload,
    },
  });
});
