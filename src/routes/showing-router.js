import { Router } from 'express';
import {
  getScreens,
  getShowings,
  getShowing,
  addShowing,
  updateShowing,
  deleteShowing,
} from '../controllers/showing-controller.js';
import { requireAdmin } from '../middlewares/auth.js';

const router = Router();

router.get('/screens', getScreens);
router.get('/', getShowings);
router.get('/:id', getShowing);
router.post('/', requireAdmin, addShowing);
router.put('/:id', requireAdmin, updateShowing);
router.delete('/:id', requireAdmin, deleteShowing);

export default router;