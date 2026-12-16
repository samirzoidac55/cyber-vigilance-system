import { Router } from 'express';
import { getReports, generateReport } from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', getReports);
router.post('/generate', authorize('ADMIN', 'SOC_ANALYST'), generateReport);

export default router;
