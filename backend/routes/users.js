import { Router } from 'express';
import { getAnalysts } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/analysts', protect, getAnalysts);

export default router;
