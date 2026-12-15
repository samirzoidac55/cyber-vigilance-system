import { Router } from 'express';
import {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
  addComment,
  getComments,
  updateStatus,
  getIncidentStats,
} from '../controllers/incidentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

// Specific paths before /:id
router.get('/stats', getIncidentStats);

router.get('/', getIncidents);
router.get('/:id', getIncidentById);
router.post('/', authorize('ADMIN', 'SOC_ANALYST'), createIncident);
router.put('/:id', authorize('ADMIN', 'SOC_ANALYST'), updateIncident);
router.delete('/:id', authorize('ADMIN'), deleteIncident);
router.patch('/:id/status', authorize('ADMIN', 'SOC_ANALYST'), updateStatus);
router.post('/:id/comments', authorize('ADMIN', 'SOC_ANALYST'), addComment);
router.get('/:id/comments', getComments);

export default router;
