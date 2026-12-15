import Incident from '../models/Incident.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import Alert from '../models/Alert.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

const SLA_HOURS = { P1: 4, P2: 8, P3: 24, P4: 72 };

export const getIncidents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, severity, priority, assignedTo, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (priority) filter.priority = priority;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { incidentRef: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: incidents,
    meta: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('assignedTo', 'name email department')
    .populate('createdBy', 'name')
    .populate('relatedAlerts');
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }
  res.json({ success: true, data: incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, priority = 'P3', assignedTo, relatedAlerts, tags } = req.body;

  const slaHours = SLA_HOURS[priority] || 24;
  const slaDeadline = new Date();
  slaDeadline.setHours(slaDeadline.getHours() + slaHours);

  const incident = await Incident.create({
    title,
    description,
    severity,
    priority,
    assignedTo,
    relatedAlerts: relatedAlerts || [],
    tags: tags || [],
    createdBy: req.user.id,
    slaDeadline,
    timeline: [
      {
        action: 'Incident créé',
        userId: req.user.id,
        userName: req.user.name,
        notes: `Priorité: ${priority}, SLA: ${slaHours}h`,
      },
    ],
  });

  if (relatedAlerts?.length) {
    await Alert.updateMany(
      { _id: { $in: relatedAlerts } },
      { relatedIncident: incident._id, status: 'IN_PROGRESS' }
    );
  }

  if (assignedTo) {
    await Notification.create({
      recipient: assignedTo,
      type: 'INCIDENT_ASSIGNED',
      title: 'Incident assigné',
      message: `L'incident ${incident.incidentRef} vous a été assigné`,
      relatedIncident: incident._id,
    });
  }

  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'INCIDENT_CREATED',
    target: incident.incidentRef,
    ipAddress: req.ip,
  });

  const io = req.app.get('io');
  if (io) {
    io.emit('new_incident', {
      id: incident._id,
      ref: incident.incidentRef,
      title: incident.title,
      severity,
    });
  }

  res.status(201).json({ success: true, data: incident });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, priority, assignedTo, tags, resolutionSummary } = req.body;
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }

  const changes = [];
  if (title && title !== incident.title) changes.push('Titre modifié');
  if (severity && severity !== incident.severity) changes.push(`Sévérité: ${severity}`);
  if (assignedTo && String(assignedTo) !== String(incident.assignedTo)) changes.push('Réassigné');

  Object.assign(incident, { title, description, severity, priority, assignedTo, tags, resolutionSummary });

  if (changes.length) {
    incident.timeline.push({
      action: 'Incident modifié',
      userId: req.user.id,
      userName: req.user.name,
      notes: changes.join(', '),
    });
  }

  await incident.save();
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'INCIDENT_UPDATED',
    target: incident.incidentRef,
    ipAddress: req.ip,
  });

  res.json({ success: true, data: incident });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }
  res.json({ success: true, data: {} });
});

export const addComment = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }

  const comment = await Comment.create({
    incident: incident._id,
    author: req.user.id,
    authorName: req.user.name,
    content: req.body.content,
  });

  incident.timeline.push({
    action: 'Commentaire ajouté',
    userId: req.user.id,
    userName: req.user.name,
    notes: req.body.content.substring(0, 100),
  });
  await incident.save();

  if (incident.assignedTo && String(incident.assignedTo) !== String(req.user.id)) {
    await Notification.create({
      recipient: incident.assignedTo,
      type: 'NEW_COMMENT',
      title: 'Nouveau commentaire',
      message: `Commentaire ajouté sur ${incident.incidentRef}`,
      relatedIncident: incident._id,
    });
  }

  const io = req.app.get('io');
  if (io) io.to(`incident-${incident._id}`).emit('new_comment', comment);

  res.status(201).json({ success: true, data: comment });
});

export const getComments = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ incident: req.params.id }).sort({ createdAt: 1 });
  res.json({ success: true, data: comments });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { status, resolutionSummary } = req.body;
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }

  const oldStatus = incident.status;
  incident.status = status;

  if (['RESOLVED', 'CLOSED'].includes(status) && !incident.resolvedAt) {
    incident.resolvedAt = new Date();
    if (resolutionSummary) incident.resolutionSummary = resolutionSummary;
  }

  if (incident.slaDeadline) {
    const now = new Date();
    const timeLeft = incident.slaDeadline - now;
    if (timeLeft < 0) incident.slaStatus = 'breached';
    else if (timeLeft < 3600000) incident.slaStatus = 'warning';
    else incident.slaStatus = 'normal';
  }

  incident.timeline.push({
    action: `Statut: ${oldStatus} → ${status}`,
    userId: req.user.id,
    userName: req.user.name,
    notes: resolutionSummary || '',
  });
  await incident.save();

  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: ['RESOLVED', 'CLOSED'].includes(status) ? 'INCIDENT_CLOSED' : 'INCIDENT_UPDATED',
    target: incident.incidentRef,
    ipAddress: req.ip,
  });

  if (incident.assignedTo && String(incident.assignedTo) !== String(req.user.id)) {
    await Notification.create({
      recipient: incident.assignedTo,
      type: 'STATUS_CHANGE',
      title: 'Statut incident modifié',
      message: `${incident.incidentRef} est maintenant ${status}`,
      relatedIncident: incident._id,
    });
  }

  res.json({ success: true, data: incident });
});

export const getIncidentStats = asyncHandler(async (req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const [byStatus, bySeverity, avgResolution, byMonth] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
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
    Incident.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      byStatus,
      bySeverity,
      avgResolutionMinutes: Math.round(avgResolution[0]?.avg || 0),
      byMonth,
    },
  });
});
