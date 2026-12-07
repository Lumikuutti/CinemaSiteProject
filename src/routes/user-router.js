import { Router } from 'express';
import { getUsers, getUser, addUser, updateUser, deleteUser, loginUser } from '../controllers/user-controller.js';
import { requireAuth, requireAdmin, requireSelfOrAdmin } from '../middlewares/auth.js';
import { avatarUpload } from '../middlewares/upload.js';

const router = Router();

router.post('/login', loginUser);
router.post('/', addUser);
router.get('/', requireAdmin, getUsers);
router.get('/:id', requireAuth, requireSelfOrAdmin, getUser);
router.put('/:id', requireAuth, requireSelfOrAdmin, avatarUpload, updateUser);
router.delete('/:id', requireAuth, requireSelfOrAdmin, deleteUser);

export default router;