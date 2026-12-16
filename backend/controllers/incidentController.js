import Incident from '../models/Incident.js';
import Alert from '../models/Alert.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getIncidents = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, severity, search } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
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
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('assignedTo', 'name email')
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

  // calcul deadline SLA selon priorité
  const slaMap = { P1: 4, P2: 8, P3: 24, P4: 72 };
  const slaDeadline = new Date();
  slaDeadline.setHours(slaDeadline.getHours() + (slaMap[priority] || 24));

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
    timeline: [{ action: 'Incident créé', userId: req.user.id, userName: req.user.name }],
  });

  if (relatedAlerts?.length) {
    await Alert.updateMany({ _id: { $in: relatedAlerts } }, { relatedIncident: incident._id, status: 'IN_PROGRESS' });
  }

  const io = req.app.get('io');
  if (io) io.emit('new_incident', { id: incident._id, ref: incident.incidentRef, title: incident.title, severity });

  res.status(201).json({ success: true, data: incident });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    res.status(404);
    throw new Error('Incident non trouvé');
  }

  const { title, description, severity, priority, assignedTo, tags, resolutionSummary } = req.body;
  Object.assign(incident, { title, description, severity, priority, assignedTo, tags, resolutionSummary });
  incident.timeline.push({ action: 'Incident modifié', userId: req.user.id, userName: req.user.name });
  await incident.save();

  res.json({ success: true, data: incident });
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

  if (['RESOLVED', 'CLOSED'].includes(status)) {
    incident.resolvedAt = new Date();
    if (resolutionSummary) incident.resolutionSummary = resolutionSummary;
  }

  incident.timeline.push({
    action: `Statut changé: ${oldStatus} → ${status}`,
    userId: req.user.id,
    userName: req.user.name,
    notes: resolutionSummary || '',
  });
  await incident.save();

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
