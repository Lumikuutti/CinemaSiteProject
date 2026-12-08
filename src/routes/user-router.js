import { Router } from 'express';
import { getUsers, getUser, addUser, updateUser, deleteUser, loginUser } from '../controllers/user-controller.js';
import { requireAuth, requireAdmin, requireSelfOrAdmin } from '../middlewares/auth.js';
import { avatarUpload } from '../middlewares/upload.js';

const router = Router();

// Public authentication and registration endpoints

/**
 * @api {post} /users/login Log in
 * @apiName LoginUser
 * @apiGroup Users
 * @apiDescription Returns the user and a JWT (valid for 2 hours). Legacy plain-text passwords are
 * upgraded to bcrypt hashes on a successful login.
 *
 * @apiBody {String} username Username.
 * @apiBody {String} password Password.
 *
 * @apiUse UserSuccess
 * @apiSuccess {String} token JWT. Send it as <code>Authorization: Bearer &lt;token&gt;</code>.
 *
 * @apiSuccessExample {json} Success:
 *     HTTP/1.1 200 OK
 *     {
 *       "user_id": 2,
 *       "username": "alice",
 *       "email": "alice@example.com",
 *       "user_role": "user",
 *       "user_avatar": null,
 *       "created_at": "2026-12-07T15:16:00.000Z",
 *       "token": "eyJhbGciOi..."
 *     }
 *
 * @apiError (400) {String} error <code>Username and password required</code>
 * @apiError (401) {String} error <code>Invalid username or password</code>
 */
router.post('/login', loginUser);

/**
 * @api {post} /users Register a user
 * @apiName AddUser
 * @apiGroup Users
 * @apiDescription Creates a new account and returns it with a JWT.
 * Username 3-50 characters; email must contain @ and end in .fi or .com;
 * password at least 8 characters with a number and a special character (max 72 bytes).
 *
 * @apiBody {String} username Username (3-50 characters).
 * @apiBody {String} email Email address.
 * @apiBody {String} password Password.
 * @apiBody {String="user","admin"} [user_role="user"] Only honoured as <code>admin</code> when the
 * request carries an admin token; otherwise the account is created as <code>user</code>.
 *
 * @apiUse UserSuccess
 * @apiSuccess {String} token JWT.
 *
 * @apiError (400) {String} error <code>Missing fields: ...</code> or a validation message.
 * @apiError (409) {String} error <code>Username or email already exists</code>
 * @apiErrorExample {json} 400 Validation:
 *     HTTP/1.1 400 Bad Request
 *     { "error": "Password must be at least 8 characters and include a number and a special character." }
 */
router.post('/', addUser);

// Protected user management and profile endpoints

/**
 * @api {get} /users List users
 * @apiName GetUsers
 * @apiGroup Users
 * @apiPermission AdminOnly
 * @apiUse AuthHeader
 * @apiDescription Returns all users sorted by username. Passwords are never returned.
 *
 * @apiSuccess {Object[]} users Array of users.
 * @apiSuccess {Number} users.user_id User id.
 * @apiSuccess {String} users.username Username.
 * @apiSuccess {String} users.email Email.
 * @apiSuccess {String} users.user_role Role.
 * @apiSuccess {String} users.user_avatar Avatar path or null.
 * @apiSuccess {String} users.created_at Creation time.
 *
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.get('/', requireAdmin, getUsers);

/**
 * @api {get} /users/:id Get one user
 * @apiName GetUser
 * @apiGroup Users
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 *
 * @apiParam {Number} id User id.
 *
 * @apiUse UserSuccess
 *
 * @apiError (404) {String} error <code>User not found</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.get('/:id', requireAuth, requireSelfOrAdmin, getUser);

/**
 * @api {put} /users/:id Update a user
 * @apiName UpdateUser
 * @apiGroup Users
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 * @apiDescription Send JSON or <code>multipart/form-data</code>. An avatar is uploaded in the file
 * field <code>user_avatar</code> (JPEG, PNG or WebP, max 10 MB); the old avatar file is deleted.
 *
 * @apiParam {Number} id User id.
 * @apiBody {String} username Username (3-50 characters).
 * @apiBody {String} email Email (ends in .fi or .com).
 * @apiBody {String} [password] New password. If empty or omitted the password is unchanged.
 * @apiBody {String} [user_role] Only applied when the caller is an admin; ignored otherwise.
 * @apiBody {File} [user_avatar] Avatar image (multipart only).
 *
 * @apiUse UserSuccess
 *
 * @apiError (400) {String} error Missing fields, validation message or invalid upload.
 * @apiError (404) {String} error <code>User not found</code>
 * @apiError (409) {String} error <code>Username or email already exists</code>
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.put('/:id', requireAuth, requireSelfOrAdmin, avatarUpload, updateUser);

/**
 * @api {delete} /users/:id Delete a user
 * @apiName DeleteUser
 * @apiGroup Users
 * @apiPermission SelfOrAdmin
 * @apiUse AuthHeader
 * @apiDescription Deletes the user <b>and all of their orders</b>, and removes the avatar file.
 *
 * @apiParam {Number} id User id.
 *
 * @apiSuccessExample {none} Success:
 *     HTTP/1.1 204 No Content
 *
 * @apiError (404) {String} error <code>User not found</code>
 * @apiError (409) {String} code <code>LAST_ADMIN</code>
 * @apiError (409) {String} error At least one admin account must always exist.
 * @apiUse UnauthorizedError
 * @apiUse ForbiddenError
 */
router.delete('/:id', requireAuth, requireSelfOrAdmin, deleteUser);

export default router;