import { Router } from 'express';
import { getSettings, updateSetting } from '../controllers/settingsController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, authorize('ADMIN'), getSettings);
router.put('/:key', protect, authorize('ADMIN'), updateSetting);

export default router;
