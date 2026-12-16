import Settings from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSettings = asyncHandler(async (req, res) => {
  const all = await Settings.find().sort({ category: 1, key: 1 });
  res.json({ success: true, data: all });
});

export const updateSetting = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const { value } = req.body;
  const setting = await Settings.findOneAndUpdate(
    { key },
    { value },
    { new: true }
  );
  if (!setting) {
    res.status(404);
    throw new Error('Paramètre non trouvé');
  }
  res.json({ success: true, data: setting });
});
