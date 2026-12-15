import { Router } from 'express';
import {
  getAlerts,
  getAlertById,
  createAlert,
  updateAlert,
  deleteAlert,
  bulkUpdateStatus,
  assignAlert,
  exportCSV,
  getAlertStats,
} from '../controllers/alertController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

// Specific paths before /:id
router.get('/stats', getAlertStats);
router.get('/export/csv', exportCSV);

router.get('/', getAlerts);
router.get('/:id', getAlertById);
router.post('/', authorize('ADMIN', 'SOC_ANALYST'), createAlert);
router.put('/:id', authorize('ADMIN', 'SOC_ANALYST'), updateAlert);
router.delete('/:id', authorize('ADMIN'), deleteAlert);
router.patch('/bulk-status', authorize('ADMIN', 'SOC_ANALYST'), bulkUpdateStatus);
router.patch('/:id/assign', authorize('ADMIN', 'SOC_ANALYST'), assignAlert);

export default router;
