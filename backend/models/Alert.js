import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      unique: true,
      default: () => `CVS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    },
    title: {
      type: String,
      required: [true, 'Alert title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Alert description is required'],
    },
    category: {
      type: String,
      enum: [
        'Malware',
        'Phishing',
        'Intrusion',
        'DDoS',
        'Ransomware',
        'Insider Threat',
        'Data Exfiltration',
        'Vulnerability',
        'Other',
      ],
      required: [true, 'Alert category is required'],
    },
    severity: {
      type: String,
      enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'],
      required: [true, 'Alert severity is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'FALSE_POSITIVE'],
      default: 'NEW',
      index: true,
    },
    sourceIp: {
      type: String,
      default: '',
    },
    destinationIp: {
      type: String,
      default: '',
    },
    hostname: {
      type: String,
      default: '',
    },
    username: {
      type: String,
      default: '',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
    relatedIncident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index on createdAt for time-based queries
alertSchema.index({ createdAt: -1 });
alertSchema.index({ severity: 1, status: 1 });
alertSchema.index({ hostname: 1 });
alertSchema.index({ username: 1 });

const Alert = mongoose.model('Alert', alertSchema);
export default Alert;
