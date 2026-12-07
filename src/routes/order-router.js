import { Router } from 'express';
import {
  getOrders,
  getUserOrders,
  getOrder,
  getAvailability,
  addOrder,
  updateOrder,
  deleteOrder,
} from '../controllers/order-controller.js';
import { requireAuth, requireAdmin } from '../middlewares/auth.js';

const router = Router();

// Specific routes must come before '/:id'
router.get('/user/:userId', requireAuth, getUserOrders); // own orders, or any user's for admins
router.get('/availability/:showingId', getAvailability); // public: just seat counts
router.get('/', requireAdmin, getOrders);
router.get('/:id', requireAuth, getOrder); // own order, or any for admins
router.post('/', requireAuth, addOrder);
router.put('/:id', requireAdmin, updateOrder);
router.delete('/:id', requireAuth, deleteOrder); // own order, or any for admins

export default router;