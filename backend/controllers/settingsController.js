import Settings from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit } from '../utils/auditLogger.js';

export const getSettings = asyncHandler(async (req, res) => {
  const all = await Settings.find();
  const result = {};
  all.forEach((s) => {
    result[s.key] = s.value;
  });
  res.json({ success: true, data: result });
});

export const updateSetting = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const { value, description } = req.body;
  const setting = await Settings.findOneAndUpdate(
    { key },
    { value, description },
    { upsert: true, new: true }
  );
  await logAudit({
    userId: req.user.id,
    userName: req.user.name,
    action: 'SETTINGS_UPDATED',
    target: key,
    ipAddress: req.ip,
  });
  res.json({ success: true, data: setting });
});
