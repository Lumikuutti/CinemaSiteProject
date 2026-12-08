import { Router } from 'express';
import { getMovies, getMovie, removeMovie, addMovie, editMovie } from '../controllers/movie-controller.js';
import { posterUpload } from '../middlewares/upload.js';
import { requireAdmin } from '../middlewares/auth.js';

const router = Router();

/**
 * @api {get} /movies List movies
 * @apiName GetMovies
 * @apiGroup Movies
 * @apiDescription Returns all movies sorted alphabetically by name.
 *
 * @apiSuccess {Object[]} movies Array of movies.
 * @apiSuccess {Number} movies.movie_id Movie id.
 * @apiSuccess {String} movies.movie_name Title.
 * @apiSuccess {Number} movies.movie_length Length in minutes.
 * @apiSuccess {String} movies.movie_desc Description or null.
 * @apiSuccess {Number} movies.movie_age_rating Age rating or null.
 * @apiSuccess {String} movies.movie_director Director.
 * @apiSuccess {String} movies.movie_poster Poster path.
 * @apiSuccess {String} movies.movie_genres Genres.
 */
router.get('/', getMovies);

/**
 * @api {get} /movies/:id Get one movie
 * @apiName GetMovie
 * @apiGroup Movies
 *
 * @apiParam {Number} id Movie id.
 *
 * @apiUse MovieSuccess
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 200 OK
 *     {
 *       "movie_id": 1,
 *       "movie_name": "Example Movie",
 *       "movie_length": 112,
 *       "movie_desc": null,
 *       "movie_age_rating": 12,
 *       "movie_director": "Jane Doe",
 *       "movie_poster": "/uploads/9c1b.jpg",
 *       "movie_genres": "Drama, Comedy"
 *     }
 *
 * @apiError (404) {String} error <code>Movie not found</code>
 */
router.get('/:id', getMovie);

/**
 * @api {post} /movies Create a movie
 * @apiName AddMovie
 * @apiGroup Movies
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription Send <code>multipart/form-data</code> (or JSON). The poster is uploaded in the
 * file field <code>movie_poster</code> (JPEG, PNG or WebP, max 10 MB); alternatively
 * <code>movie_poster</code> can be a text path. Empty <code>movie_desc</code> and
 * <code>movie_age_rating</code> are stored as null.
 *
 * @apiBody {String} movie_name Title.
 * @apiBody {Number} movie_length Length in minutes.
 * @apiBody {String} movie_director Director.
 * @apiBody {File} movie_poster Poster image (or a path as text).
 * @apiBody {String} movie_genres Genres.
 * @apiBody {String} [movie_desc] Description.
 * @apiBody {Number} [movie_age_rating] Age rating.
 *
 * @apiSuccess (201) {Number} movie_id Id of the created movie.
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 201 Created
 *     { "movie_id": 5 }
 *
 * @apiError (400) {String} error <code>Missing fields: ...</code> or invalid upload.
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.post('/', requireAdmin, posterUpload, addMovie);

/**
 * @api {put} /movies/:id Update a movie
 * @apiName EditMovie
 * @apiGroup Movies
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription Same fields as creating a movie. Fields that are not sent keep their current
 * value. Uploading a new <code>movie_poster</code> replaces and deletes the old poster file.
 *
 * @apiParam {Number} id Movie id.
 * @apiBody {String} [movie_name] Title.
 * @apiBody {Number} [movie_length] Length in minutes.
 * @apiBody {String} [movie_director] Director.
 * @apiBody {File} [movie_poster] Poster image.
 * @apiBody {String} [movie_genres] Genres.
 * @apiBody {String} [movie_desc] Description.
 * @apiBody {Number} [movie_age_rating] Age rating.
 *
 * @apiSuccessExample {none} Success:
 *     HTTP/1.1 204 No Content
 *
 * @apiError (400) {String} error Validation error or invalid upload.
 * @apiError (404) {String} error <code>Movie not found</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.put('/:id', requireAdmin, posterUpload, editMovie);

/**
 * @api {delete} /movies/:id Delete a movie
 * @apiName RemoveMovie
 * @apiGroup Movies
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id Movie id.
 *
 * @apiSuccessExample {none} Success:
 *     HTTP/1.1 204 No Content
 *
 * @apiError (404) {String} error <code>Movie not found</code>
 * @apiError (409) {String} code <code>MOVIE_HAS_SHOWINGS</code>
 * @apiError (409) {String} error <code>Cannot delete a movie that already has showings</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.delete('/:id', requireAdmin, removeMovie);

export default router;