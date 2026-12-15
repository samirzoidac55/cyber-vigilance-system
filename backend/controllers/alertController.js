import Alert from '../models/Alert.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

export const getAlerts = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    severity,
    status,
    category,
    search,
    dateFrom,
    dateTo,
    assignedTo,
  } = req.query;

  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { hostname: { $regex: search, $options: 'i' } },
    ];
  }
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [alerts, total] = await Promise.all([
    Alert.find(filter)
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Alert.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: alerts,
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

export const getAlertById = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id)
    .populate('assignedTo', 'name email')
    .populate('relatedIncident', 'incidentRef title');
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  res.json({ success: true, data: alert });
});

export const createAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.create(req.body);
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'ALERT_CREATED',
    target: alert.alertId,
    ipAddress: req.ip,
  });
  const io = req.app.get('io');
  if (io) io.emit('new_alert', alert);
  res.status(201).json({ success: true, data: alert });
});

export const updateAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'ALERT_UPDATED',
    target: alert.alertId,
    ipAddress: req.ip,
  });
  res.json({ success: true, data: alert });
});

export const deleteAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndDelete(req.params.id);
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'ALERT_DELETED',
    target: alert.alertId,
    ipAddress: req.ip,
  });
  res.json({ success: true, data: {} });
});

export const bulkUpdateStatus = asyncHandler(async (req, res) => {
  const { ids, status } = req.body;
  if (!ids || !Array.isArray(ids) || !status) {
    res.status(400);
    throw new Error('ids (array) et status requis');
  }
  const result = await Alert.updateMany({ _id: { $in: ids } }, { status });
  res.json({ success: true, data: { modified: result.modifiedCount } });
});

export const assignAlert = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { assignedTo: userId, status: 'IN_PROGRESS' },
    { new: true }
  ).populate('assignedTo', 'name email');
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  res.json({ success: true, data: alert });
});

export const exportCSV = asyncHandler(async (req, res) => {
  const { severity, status, category } = req.query;
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (category) filter.category = category;

  const alerts = await Alert.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

  const headers = ['ID,Titre,Catégorie,Sévérité,Statut,IP Source,IP Destination,Hostname,Utilisateur,Date'];
  const rows = alerts.map((a) =>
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
  );

  const csv = [...headers, ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=alertes.csv');
  res.send(csv);
});

export const getAlertStats = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [bySeverity, byStatus, byCategory, overTime] = await Promise.all([
    Alert.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Alert.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Alert.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Alert.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({ success: true, data: { bySeverity, byStatus, byCategory, overTime } });
});
