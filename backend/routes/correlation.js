import { Router } from 'express';
import { getCorrelations, createIncidentFromGroup } from '../controllers/correlationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('ADMIN', 'SOC_ANALYST'));

router.get('/', getCorrelations);
router.post('/create-incident', createIncidentFromGroup);

export default router;
