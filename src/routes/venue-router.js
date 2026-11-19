import { Router } from 'express';
import {
  getVenues,
  getVenue,
  addVenue,
  updateVenue,
  deleteVenue,
} from '../controllers/venue-controller.js';

const router = Router();

router.get('/', getVenues);
router.get('/:id', getVenue);
router.post('/', addVenue);
router.put('/:id', updateVenue);
router.delete('/:id', deleteVenue);

export default router;