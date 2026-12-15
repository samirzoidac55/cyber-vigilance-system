import { Router } from 'express';
import { analyzeAlertById } from '../controllers/aiController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/analyze/:alertId', protect, authorize('ADMIN', 'SOC_ANALYST'), analyzeAlertById);

export default router;
