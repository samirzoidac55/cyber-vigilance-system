import Alert from '../models/Alert.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAlerts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, severity, status, category, search, dateFrom, dateTo } = req.query;

  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (category) filter.category = category;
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
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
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
  // notifier les clients connectés en temps réel
  const io = req.app.get('io');
  if (io) io.emit('new_alert', alert);
  res.status(201).json({ success: true, data: alert });
});

export const updateAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  res.json({ success: true, data: alert });
});

export const deleteAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndDelete(req.params.id);
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  res.json({ success: true, data: {} });
});

export const assignAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findByIdAndUpdate(
    req.params.id,
    { assignedTo: req.body.userId, status: 'IN_PROGRESS' },
    { new: true }
  ).populate('assignedTo', 'name email');
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  res.json({ success: true, data: alert });
});

export const bulkUpdateStatus = asyncHandler(async (req, res) => {
  const { ids, status } = req.body;
  if (!ids?.length || !status) {
    res.status(400);
    throw new Error('ids et status sont requis');
  }
  const result = await Alert.updateMany({ _id: { $in: ids } }, { status });
  res.json({ success: true, data: { modifiedCount: result.modifiedCount } });
});

export const getAlertStats = asyncHandler(async (req, res) => {
  const [bySeverity, byStatus, total] = await Promise.all([
    Alert.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Alert.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Alert.countDocuments(),
  ]);
  res.json({ success: true, data: { total, bySeverity, byStatus } });
});

// export CSV simple
export const exportCSV = asyncHandler(async (req, res) => {
  const alerts = await Alert.find().sort({ createdAt: -1 }).limit(2000).lean();
  const lines = ['ID,Titre,Catégorie,Sévérité,Statut,Hostname,Date'];
  alerts.forEach(a => {
    lines.push([a.alertId, `"${a.title}"`, a.category, a.severity, a.status, a.hostname || '', new Date(a.createdAt).toISOString()].join(','));
  });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename=alertes.csv');
  res.send(lines.join('\n'));
});
