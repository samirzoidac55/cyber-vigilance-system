import Alert from '../models/Alert.js';
import { analyzeAlert } from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const analyzeAlertById = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.alertId);
  if (!alert) {
    res.status(404);
    throw new Error('Alerte non trouvée');
  }
  const analysis = await analyzeAlert(alert);
  res.json({ success: true, data: analysis });
});
