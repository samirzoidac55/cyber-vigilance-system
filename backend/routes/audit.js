import { Router } from 'express';
import { getAuditLogs } from '../controllers/auditController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, authorize('ADMIN', 'SOC_ANALYST'), getAuditLogs);

export default router;
