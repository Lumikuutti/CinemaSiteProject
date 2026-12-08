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

// Named routes must be registered before the parameterized '/:id' route

/**
 * @api {get} /orders/user/:userId List a user's orders
 * @apiName GetUserOrders
 * @apiGroup Orders
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 * @apiDescription Orders of one user, sorted by showing date (earliest first).
 *
 * @apiParam {Number} userId User id.
 *
 * @apiSuccess {Object[]} orders Array of orders.
 * @apiSuccess {Number} orders.order_id Order id.
 * @apiSuccess {Number} orders.user_id Buyer's user id.
 * @apiSuccess {String} orders.username Buyer's username.
 * @apiSuccess {Number} orders.showings_id Showing id.
 * @apiSuccess {Number} orders.movie_id Movie id.
 * @apiSuccess {String} orders.created_at Order time.
 * @apiSuccess {String} orders.showing_date Showing start time.
 * @apiSuccess {Number} orders.movie_ticket_price Ticket price.
 * @apiSuccess {String} orders.movie_name Movie title.
 * @apiSuccess {String} orders.screen_name Screen name.
 * @apiSuccess {String} orders.venue_name Venue name.
 * @apiSuccess {String} orders.city City.
 *
 * @apiError (400) {String} error <code>Invalid user id</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.get('/user/:userId', requireAuth, getUserOrders); // Ownership or admin role verified in controller

/**
 * @api {get} /orders/availability/:showingId Seat availability
 * @apiName GetAvailability
 * @apiGroup Orders
 * @apiDescription Public. Seat counts for one showing.
 *
 * @apiParam {Number} showingId Showing id.
 *
 * @apiSuccess {Number} max_tickets Total tickets.
 * @apiSuccess {Number} taken Tickets sold.
 * @apiSuccess {Number} remaining Tickets left.
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 200 OK
 *     { "max_tickets": 120, "taken": 2, "remaining": 118 }
 *
 * @apiError (404) {String} error <code>Showing not found</code>
 */
router.get('/availability/:showingId', getAvailability); // Public endpoint for live seat counts

/**
 * @api {get} /orders List all orders
 * @apiName GetOrders
 * @apiGroup Orders
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription All orders, newest first. Each item has the same fields as a single order.
 *
 * @apiSuccess {Object[]} orders Array of orders.
 * @apiSuccess {Number} orders.order_id Order id.
 * @apiSuccess {Number} orders.user_id Buyer's user id.
 * @apiSuccess {String} orders.username Buyer's username.
 * @apiSuccess {Number} orders.showings_id Showing id.
 * @apiSuccess {Number} orders.movie_id Movie id.
 * @apiSuccess {String} orders.created_at Order time.
 * @apiSuccess {String} orders.showing_date Showing start time.
 * @apiSuccess {Number} orders.movie_ticket_price Ticket price.
 * @apiSuccess {String} orders.movie_name Movie title.
 * @apiSuccess {String} orders.screen_name Screen name.
 * @apiSuccess {String} orders.venue_name Venue name.
 * @apiSuccess {String} orders.city City.
 *
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.get('/', requireAdmin, getOrders);

/**
 * @api {get} /orders/:id Get one order
 * @apiName GetOrder
 * @apiGroup Orders
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id Order id.
 *
 * @apiUse OrderSuccess
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 200 OK
 *     {
 *       "order_id": 31,
 *       "user_id": 2,
 *       "username": "alice",
 *       "showings_id": 10,
 *       "movie_id": 1,
 *       "created_at": "2026-12-07T15:20:00.000Z",
 *       "showing_date": "2026-12-20T17:30:00.000Z",
 *       "movie_ticket_price": 12,
 *       "movie_name": "Example Movie",
 *       "screen_name": "1",
 *       "venue_name": "Kino Revontuli",
 *       "city": "Helsinki"
 *     }
 *
 * @apiError (404) {String} error <code>Order not found</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.get('/:id', requireAuth, getOrder); // Ownership or admin role verified in controller

/**
 * @api {post} /orders Create an order
 * @apiName AddOrder
 * @apiGroup Orders
 * @apiPermission AuthRequired
 * @apiUse AuthHeader
 * @apiDescription Buys one ticket for a showing. The buyer is always the logged-in user (taken from
 * the token, never from the body). The seat check and insert run in one transaction.
 *
 * @apiBody {Number} showings_id Id of the showing.
 *
 * @apiUse OrderSuccess
 *
 * @apiError (400) {String} error <code>Missing or invalid field: showings_id</code>
 * @apiError (404) {String} error <code>Showing not found</code>
 * @apiError (409) {String} error <code>This showing is sold out</code>
 * @apiUse UnauthorizedError
 */
router.post('/', requireAuth, addOrder);

/**
 * @api {put} /orders/:id Update an order
 * @apiName UpdateOrder
 * @apiGroup Orders
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription Unsent values keep their current value. Moving an order to another showing checks
 * the capacity there and updates the seat counts of both showings.
 *
 * @apiParam {Number} id Order id.
 * @apiBody {Number} [user_id] New buyer.
 * @apiBody {Number} [showings_id] New showing.
 *
 * @apiUse OrderSuccess
 *
 * @apiError (400) {String} error <code>Invalid user_id or showings_id</code> or <code>User or showing does not exist</code>
 * @apiError (404) {String} error <code>Order not found</code> or <code>Showing not found</code>
 * @apiError (409) {String} error <code>This showing is sold out</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.put('/:id', requireAdmin, updateOrder);

/**
 * @api {delete} /orders/:id Cancel an order
 * @apiName DeleteOrder
 * @apiGroup Orders
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id Order id.
 *
 * @apiSuccessExample {none} Success:
 *     HTTP/1.1 204 No Content
 *
 * @apiError (404) {String} error <code>Order not found</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.delete('/:id', requireAuth, deleteOrder); // Ownership or admin role verified in controller

export default router;