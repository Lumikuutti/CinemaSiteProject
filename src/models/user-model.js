import pool from '../utils/database.js';

export async function getAllUsers() {
  const [rows] = await pool.query(
    'SELECT user_id, username, email, user_role, user_avatar, created_at FROM Users ORDER BY username'
  );
  return rows;
}

export async function getUserById(id) {
  const [rows] = await pool.query(
    'SELECT user_id, username, email, user_role, user_avatar, created_at FROM Users WHERE user_id = ?',
    [id]
  );
  return rows[0] ?? null;
}

export async function createUser(u) {
  const [result] = await pool.query(
    `INSERT INTO Users (username, password, email, user_role, user_avatar)
     VALUES (?, ?, ?, ?, ?)`,
    [u.username, u.password, u.email, u.user_role ?? 'user', u.user_avatar ?? null]
  );
  return result.insertId;
}

export async function updateUser(id, u) {
  if (u.password) {
    const [result] = await pool.query(
      `UPDATE Users
       SET username = ?, password = ?, email = ?, user_role = ?, user_avatar = ?
       WHERE user_id = ?`,
      [u.username, u.password, u.email, u.user_role ?? 'user', u.user_avatar ?? null, id]
    );
    return result.affectedRows > 0;
  }

  const [result] = await pool.query(
    `UPDATE Users
     SET username = ?, email = ?, user_role = ?, user_avatar = ?
     WHERE user_id = ?`,
    [u.username, u.email, u.user_role ?? 'user', u.user_avatar ?? null, id]
  );
  return result.affectedRows > 0;
}

export async function deleteUser(id) {
  const [result] = await pool.query('DELETE FROM Users WHERE user_id = ?', [id]);
  return result.affectedRows > 0;
}

export async function getUserByUsername(username) {
  const [rows] = await pool.query(
    'SELECT user_id, username, password, email, user_role, user_avatar, created_at FROM Users WHERE username = ?',
    [username]
  );
  return rows[0] ?? null;
}