import { Router } from 'express';
import {
  getUsers,
  getUser,
  addUser,
  updateUser,
  deleteUser,
  loginUser,
} from '../controllers/user-controller.js';

const router = Router();

router.get('/', getUsers);
router.post('/login', loginUser);
router.get('/:id', getUser);
router.post('/', addUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;