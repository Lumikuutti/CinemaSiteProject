import { Router } from 'express';
import {
  getScreens,
  getShowings,
  getShowing,
  addShowing,
  updateShowing,
  deleteShowing,
} from '../controllers/showing-controller.js';

const router = Router();

router.get('/screens', getScreens);
router.get('/', getShowings);
router.get('/:id', getShowing);
router.post('/', addShowing);
router.put('/:id', updateShowing);
router.delete('/:id', deleteShowing);

export default router;