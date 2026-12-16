import { Router } from 'express';
import { getAnalysts, getUsers, getUserById, createUser, updateUser, deleteUser } from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/analysts', getAnalysts);
router.get('/', authorize('ADMIN'), getUsers);
router.get('/:id', authorize('ADMIN', 'SOC_ANALYST'), getUserById);
router.post('/', authorize('ADMIN'), createUser);
router.patch('/:id', authorize('ADMIN'), updateUser);
router.delete('/:id', authorize('ADMIN'), deleteUser);

export default router;
