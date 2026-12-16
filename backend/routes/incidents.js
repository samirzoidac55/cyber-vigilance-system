import { Router } from 'express';
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  updateStatus,
} from '../controllers/incidentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', getIncidents);
router.get('/:id', getIncidentById);
router.post('/', authorize('ADMIN', 'SOC_ANALYST'), createIncident);
router.put('/:id', authorize('ADMIN', 'SOC_ANALYST'), updateIncident);
router.delete('/:id', authorize('ADMIN'), deleteIncident);
router.patch('/:id/status', authorize('ADMIN', 'SOC_ANALYST'), updateStatus);

export default router;
