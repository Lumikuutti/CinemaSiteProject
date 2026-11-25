import * as User from '../models/user-model.js';
import jwt from 'jsonwebtoken';

function makeToken(user) {
  return jwt.sign(
    { user_id: user.user_id, user_role: user.user_role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

const REQUIRED = ['username', 'password', 'email'];

function validate(body) {
  const missing = REQUIRED.filter((f) => body[f] === undefined || body[f] === '');
  return missing.length ? `Missing fields: ${missing.join(', ')}` : null;
}

export async function getUsers(req, res) {
  res.json(await User.getAllUsers());
}

export async function getUser(req, res) {
  const user = await User.getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
}

export async function addUser(req, res) {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const id = await User.createUser(req.body);
    const createdUser = await User.getUserById(id);
    res.status(201).json(createdUser);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function updateUser(req, res) {
  const { username, email } = req.body;
  if (!username || !email) {
    return res.status(400).json({ error: 'Missing fields: username, email' });
  }

  try {
    const ok = await User.updateUser(req.params.id, req.body);
    if (!ok) return res.status(404).json({ error: 'User not found' });

    const updatedUser = await User.getUserById(req.params.id);
    res.json(updatedUser);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function deleteUser(req, res) {
  try {
    const ok = await User.deleteUser(req.params.id);
    if (!ok) return res.status(404).json({ error: 'User not found' });
    res.status(204).end();
  } catch (err) {
    // Jos käyttäjällä on tilauksia Orders-taulussa, FK estää poiston
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete user with existing orders' });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function loginUser(req, res) {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = await User.getUserByUsername(username);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const { password: _, ...safeUser } = user;
  res.json({ ...safeUser, token: makeToken(user) });
}