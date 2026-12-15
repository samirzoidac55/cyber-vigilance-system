import { Router } from 'express';
import {
  getStatus,
  start,
  pause,
  stop,
  generateOne,
  setFrequency,
} from '../controllers/simulatorController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('ADMIN'));

router.get('/status', getStatus);
router.post('/start', start);
router.post('/pause', pause);
router.post('/stop', stop);
router.post('/generate-one', generateOne);
router.put('/frequency', setFrequency);

export default router;
