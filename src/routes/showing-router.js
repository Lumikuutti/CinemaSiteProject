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

// Named routes must be registered before the parameterized '/:id' route

/**
 * @api {get} /showings/screens List screens
 * @apiName GetScreens
 * @apiGroup Showings
 * @apiDescription Returns all screens with their venue, sorted by venue and screen name.
 *
 * @apiSuccess {Object[]} screens Array of screens.
 * @apiSuccess {Number} screens.showing_screen_id Screen id.
 * @apiSuccess {Number} screens.venue_id Venue id.
 * @apiSuccess {String} screens.screen_name Screen name.
 * @apiSuccess {Number} screens.seats_max Number of seats.
 * @apiSuccess {String} screens.venue_name Venue name.
 * @apiSuccess {String} screens.city City.
 */
router.get('/screens', getScreens);

/**
 * @api {get} /showings List showings
 * @apiName GetShowings
 * @apiGroup Showings
 * @apiDescription Returns all showings sorted by date. Available tickets are calculated from the orders.
 *
 * @apiSuccess {Object[]} showings Array of showings.
 * @apiSuccess {Number} showings.showings_id Showing id.
 * @apiSuccess {Number} showings.showing_screen_id Screen id.
 * @apiSuccess {String} showings.showing_date Start time (ISO 8601).
 * @apiSuccess {Number} showings.showing_max_tickets Total tickets.
 * @apiSuccess {Number} showings.showing_available_tickets Tickets left.
 * @apiSuccess {Number} showings.tickets_sold Tickets sold.
 * @apiSuccess {Number} showings.movie_id Movie id.
 * @apiSuccess {Number} showings.movie_ticket_price Ticket price.
 * @apiSuccess {String} showings.movie_name Movie title.
 * @apiSuccess {String} showings.screen_name Screen name.
 * @apiSuccess {Number} showings.seats_max Seats on the screen.
 * @apiSuccess {Number} showings.venue_id Venue id.
 * @apiSuccess {String} showings.venue_name Venue name.
 * @apiSuccess {String} showings.city City.
 */
router.get('/', getShowings);

/**
 * @api {get} /showings/:id Get one showing
 * @apiName GetShowing
 * @apiGroup Showings
 *
 * @apiParam {Number} id Showing id.
 *
 * @apiUse ShowingSuccess
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 200 OK
 *     {
 *       "showings_id": 10,
 *       "showing_screen_id": 1,
 *       "showing_date": "2026-12-20T17:30:00.000Z",
 *       "showing_max_tickets": 120,
 *       "showing_available_tickets": 118,
 *       "tickets_sold": 2,
 *       "movie_id": 1,
 *       "movie_ticket_price": 12,
 *       "movie_name": "Example Movie",
 *       "screen_name": "1",
 *       "seats_max": 120,
 *       "venue_id": 1,
 *       "venue_name": "Kino Revontuli",
 *       "city": "Helsinki"
 *     }
 *
 * @apiError (404) {String} error <code>Showing not found</code>
 */
router.get('/:id', getShowing);

/**
 * @api {post} /showings Create a showing
 * @apiName AddShowing
 * @apiGroup Showings
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 *
 * @apiBody {Number} showing_screen_id Id of an existing screen.
 * @apiBody {String} showing_date Date and time of the showing.
 * @apiBody {Number} movie_id Id of an existing movie.
 * @apiBody {Number} movie_ticket_price Ticket price (integer).
 * @apiBody {Number} [showing_max_tickets] Capped at the screen's seats_max; defaults to seats_max.
 *
 * @apiUse ShowingSuccess
 *
 * @apiError (400) {String} error <code>Missing fields: ...</code>, <code>Screen is not available</code> or <code>Screen or movie is not available</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.post('/', requireAdmin, addShowing); // Admin-only route

/**
 * @api {put} /showings/:id Update a showing
 * @apiName UpdateShowing
 * @apiGroup Showings
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription Fields that are not sent keep their current value.
 * <code>showing_max_tickets</code> is always reset to the (new) screen's <code>seats_max</code>.
 *
 * @apiParam {Number} id Showing id.
 * @apiBody {Number} [showing_screen_id] Screen id.
 * @apiBody {String} [showing_date] Date and time.
 * @apiBody {Number} [movie_id] Movie id.
 * @apiBody {Number} [movie_ticket_price] Ticket price.
 *
 * @apiUse ShowingSuccess
 *
 * @apiError (400) {String} error Validation error, unknown screen or movie, or the new screen has fewer seats than the tickets already sold.
 * @apiError (404) {String} error <code>Showing not found</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.put('/:id', requireAdmin, updateShowing); // Admin-only route

/**
 * @api {delete} /showings/:id Delete a showing
 * @apiName DeleteShowing
 * @apiGroup Showings
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id Showing id.
 *
 * @apiSuccessExample {none} Success:
 *     HTTP/1.1 204 No Content
 *
 * @apiError (404) {String} error <code>Showing not found</code>
 * @apiError (409) {String} error <code>Cannot delete a showing that has orders</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.delete('/:id', requireAdmin, deleteShowing); // Admin-only route

export default router;