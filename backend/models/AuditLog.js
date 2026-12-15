import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    userName: {
      type: String,
    },
    action: {
      type: String,
      enum: [
        'LOGIN',
        'LOGOUT',
        'USER_CREATED',
        'USER_UPDATED',
        'USER_DELETED',
        'ALERT_CREATED',
        'ALERT_UPDATED',
        'ALERT_DELETED',
        'INCIDENT_CREATED',
        'INCIDENT_UPDATED',
        'INCIDENT_CLOSED',
        'REPORT_GENERATED',
        'ROLE_CHANGED',
        'SETTINGS_UPDATED',
      ],
      required: true,
    },
    target: {
      type: String,
      default: '',
    },
    details: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
