/**
 * Shared apiDoc definitions. This file contains only documentation comments;
 * it is never imported by the application.
 */

/**
 * @apiDefine AuthRequired Logged-in user
 * Any logged-in user. Send the JWT in the Authorization header.
 */

/**
 * @apiDefine SelfOrAdmin Own record or admin
 * The logged-in user acting on their own record, or any admin.
 */

/**
 * @apiDefine AdminOnly Admin
 * Only users with the role "admin".
 */

/**
 * @apiDefine AuthHeader
 * @apiHeader {String} Authorization Bearer token, e.g. <code>Bearer eyJhbGciOi...</code>
 */

/**
 * @apiDefine UnauthorizedError
 * @apiError (401) {String} error <code>Login required</code> (no token) or <code>Invalid or expired token</code>.
 * @apiErrorExample {json} 401 Unauthorized:
 *     HTTP/1.1 401 Unauthorized
 *     { "error": "Login required" }
 */

/**
 * @apiDefine ForbiddenError
 * @apiError (403) {String} error <code>Admins only</code> or <code>Not allowed</code>.
 * @apiErrorExample {json} 403 Forbidden:
 *     HTTP/1.1 403 Forbidden
 *     { "error": "Admins only" }
 */

/**
 * @apiDefine UserSuccess
 * @apiSuccess {Number} user_id Unique user id.
 * @apiSuccess {String} username Username.
 * @apiSuccess {String} email Email address.
 * @apiSuccess {String="user","admin"} user_role Role of the user.
 * @apiSuccess {String} [user_avatar] Path of the avatar image, e.g. <code>/uploads/uuid.png</code>.
 * @apiSuccess {String} created_at Creation time (ISO 8601).
 */

/**
 * @apiDefine MovieSuccess
 * @apiSuccess {Number} movie_id Unique movie id.
 * @apiSuccess {String} movie_name Title.
 * @apiSuccess {Number} movie_length Length in minutes.
 * @apiSuccess {String} [movie_desc] Description (null if not set).
 * @apiSuccess {Number} [movie_age_rating] Age rating (null if not set).
 * @apiSuccess {String} movie_director Director.
 * @apiSuccess {String} movie_poster Poster path, e.g. <code>/uploads/uuid.jpg</code>.
 * @apiSuccess {String} movie_genres Genres as free text.
 */

/**
 * @apiDefine ShowingSuccess
 * @apiSuccess {Number} showings_id Unique showing id.
 * @apiSuccess {Number} showing_screen_id Screen id.
 * @apiSuccess {String} showing_date Start time (ISO 8601).
 * @apiSuccess {Number} showing_max_tickets Total tickets for this showing.
 * @apiSuccess {Number} showing_available_tickets Tickets still available (calculated from orders).
 * @apiSuccess {Number} tickets_sold Tickets sold so far.
 * @apiSuccess {Number} movie_id Movie id.
 * @apiSuccess {Number} movie_ticket_price Ticket price.
 * @apiSuccess {String} movie_name Movie title.
 * @apiSuccess {String} screen_name Screen name.
 * @apiSuccess {Number} seats_max Seats on the screen.
 * @apiSuccess {Number} venue_id Venue id.
 * @apiSuccess {String} venue_name Venue name.
 * @apiSuccess {String} city City of the venue.
 */

/**
 * @apiDefine OrderSuccess
 * @apiSuccess {Number} order_id Unique order id.
 * @apiSuccess {Number} user_id Buyer's user id.
 * @apiSuccess {String} username Buyer's username.
 * @apiSuccess {Number} showings_id Showing id.
 * @apiSuccess {Number} movie_id Movie id.
 * @apiSuccess {String} created_at Order time (ISO 8601).
 * @apiSuccess {String} showing_date Showing start time (ISO 8601).
 * @apiSuccess {Number} movie_ticket_price Ticket price.
 * @apiSuccess {String} movie_name Movie title.
 * @apiSuccess {String} screen_name Screen name.
 * @apiSuccess {String} venue_name Venue name.
 * @apiSuccess {String} city City.
 */
