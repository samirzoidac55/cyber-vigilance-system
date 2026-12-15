import AuditLog from '../models/AuditLog.js';

export const logAudit = async ({
  userId,
  userName,
  action,
  target = '',
  details = '',
  ipAddress = '',
  userAgent = '',
}) => {
  try {
    await AuditLog.create({ userId, userName, action, target, details, ipAddress, userAgent });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};
