import mongoose from 'mongoose';

const timelineEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String },
    timestamp: { type: Date, default: Date.now },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentRef: {
      type: String,
      unique: true,
      default: () => `INC-${Date.now()}`,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
    },
    severity: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
      required: [true, 'Incident severity is required'],
      index: true,
    },
    priority: {
      type: String,
      enum: ['P1', 'P2', 'P3', 'P4'],
      default: 'P3',
    },
    status: {
      type: String,
      enum: ['NEW', 'INVESTIGATING', 'CONTAINED', 'RESOLVED', 'CLOSED'],
      default: 'NEW',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    relatedAlerts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Alert',
      },
    ],
    resolutionSummary: {
      type: String,
      default: '',
    },
    resolvedAt: {
      type: Date,
    },
    slaDeadline: {
      type: Date,
    },
    timeline: [timelineEntrySchema],
    tags: [{ type: String }],
  },
  { timestamps: true }
);

// Virtual: resolution time in minutes
incidentSchema.virtual('resolutionTimeMinutes').get(function () {
  if (!this.resolvedAt || !this.createdAt) return null;
  return Math.round((this.resolvedAt - this.createdAt) / 60000);
});

incidentSchema.set('toJSON', { virtuals: true });
incidentSchema.set('toObject', { virtuals: true });

const Incident = mongoose.model('Incident', incidentSchema);
export default Incident;
