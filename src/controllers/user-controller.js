import fs from 'fs/promises';
import path from 'path';
import * as User from '../models/user-model.js';
import { UPLOAD_DIR } from '../middlewares/upload.js';
import jwt from 'jsonwebtoken';
import { hashPassword, isHashed, verifyPassword } from '../utils/password.js';

// Delete an uploaded avatar file from disk if it resides in /uploads/, ignoring missing-file errors
async function removeAvatarFile(avatarPath) {
  if (!avatarPath || !avatarPath.startsWith('/uploads/')) return;
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(avatarPath))).catch(() => {});
}

// Sign a 2-hour JWT containing the user's ID and role
function makeToken(user) {
  return jwt.sign(
    { user_id: user.user_id, user_role: user.user_role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

const REQUIRED = ['username', 'password', 'email'];

// Validate username, email domain (.fi/.com), and password strength/byte-length rules
function validateUserFields({ username, email, password }, requirePassword = true) {
  const trimmedUsername = String(username ?? '').trim();
  const trimmedEmail = String(email ?? '').trim();

  if (trimmedUsername.length < 3 || trimmedUsername.length > 50) {
    return 'Username must be 3–50 characters long.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.(fi|com)$/i;
  if (!emailRegex.test(trimmedEmail)) {
    return 'Email must contain @ and end with .fi or .com.';
  }

  if (requirePassword || (password !== undefined && password !== '')) {
    const pwd = String(password ?? '');
    const hasNumber = /\d/.test(pwd);
    const hasSpecialChar = /[^A-Za-z0-9]/.test(pwd);

    if (pwd.length < 8 || !hasNumber || !hasSpecialChar) {
      return 'Password must be at least 8 characters and include a number and a special character.';
    }
    // bcrypt only uses the first 72 bytes of the input
    if (Buffer.byteLength(pwd, 'utf8') > 72) {
      return 'Password must be at most 72 bytes long.';
    }
  }

  return null;
}

// Ensure all required registration fields are present before validating field formats
function validate(body) {
  const missing = REQUIRED.filter((f) => body[f] === undefined || body[f] === '');
  if (missing.length) return `Missing fields: ${missing.join(', ')}`;
  return validateUserFields(body, true);
}

// Verify optional Bearer token on public registration route to check if an admin is creating the account
function isCallerAdmin(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return false;
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    return payload.user_role === 'admin';
  } catch {
    return false;
  }
}

// GET /api/users - Return all users (admin route)
export async function getUsers(req, res) {
  res.json(await User.getAllUsers());
}

// GET /api/users/:id - Return a single user or 404 if not found
export async function getUser(req, res) {
  const user = await User.getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
}

// POST /api/users - Register a new user (or admin if created by an authenticated admin) and return JWT
export async function addUser(req, res) {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });

  // Prevent privilege escalation on self-registration
  const role = req.body.user_role === 'admin' && isCallerAdmin(req) ? 'admin' : 'user';

  try {
    const id = await User.createUser({
      ...req.body,
      username: req.body.username.trim(),
      email: req.body.email.trim(),
      user_role: role,
    });
    const createdUser = await User.getUserById(id);
    res.status(201).json({ ...createdUser, token: makeToken(createdUser) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

// PUT /api/users/:id - Update user profile/avatar, preserving role unless updated by an admin
export async function updateUser(req, res) {
  const existing = await User.getUserById(req.params.id);
  if (!existing) {
    if (req.file) await removeAvatarFile(`/uploads/${req.file.filename}`);
    return res.status(404).json({ error: 'User not found' });
  }

  const { username, email } = req.body;
  if (!username || !email) {
    if (req.file) await removeAvatarFile(`/uploads/${req.file.filename}`);
    return res.status(400).json({ error: 'Missing fields: username, email' });
  }

  const fieldError = validateUserFields(req.body, false);
  if (fieldError) {
    if (req.file) await removeAvatarFile(`/uploads/${req.file.filename}`);
    return res.status(400).json({ error: fieldError });
  }

  const nextAvatar = req.file
    ? `/uploads/${req.file.filename}`
    : existing.user_avatar;

  const safeBody = {
    ...existing,
    ...req.body,
    username: username.trim(),
    email: email.trim(),
    user_avatar: nextAvatar,
  };

  // Non-admin users cannot elevate their own role
  if (req.user.user_role !== 'admin') {
    safeBody.user_role = existing.user_role;
  }

  try {
    await User.updateUser(req.params.id, safeBody);
    if (req.file) {
      await removeAvatarFile(existing.user_avatar);
    }

    const updatedUser = await User.getUserById(req.params.id);
    res.json(updatedUser);
  } catch (err) {
    // Clean up newly uploaded avatar if the database update fails
    if (req.file) await removeAvatarFile(nextAvatar);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

// DELETE /api/users/:id - Delete user and avatar file while protecting the last remaining admin
export async function deleteUser(req, res) {
  try {
    const existing = await User.getUserById(req.params.id);
    const ok = await User.deleteUser(req.params.id);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    if (existing) await removeAvatarFile(existing.user_avatar);
    res.status(204).end();
  } catch (err) {
    if (err.code === 'LAST_ADMIN') {
      return res.status(409).json({
        code: 'LAST_ADMIN',
        error:
          'At least one admin account must always exist. To delete this admin account, go to Admin Tools -> Manage Users and create another admin account first.',
      });
    }
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete user with existing orders' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

// POST /api/users/login - Authenticate credentials, migrate legacy hashes if needed, and issue JWT
export async function loginUser(req, res) {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = await User.getUserByUsername(username);
  if (!user || !(await verifyPassword(password, user.password))) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  // Upgrade legacy plain-text passwords to bcrypt on successful login
  if (!isHashed(user.password)) {
    await User.setPasswordHash(user.user_id, await hashPassword(password));
  }

  // Strip password hash before returning user object
  const { password: _, ...safeUser } = user;
  res.json({ ...safeUser, token: makeToken(user) });
}