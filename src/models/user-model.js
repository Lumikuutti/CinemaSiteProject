import pool from '../utils/database.js';
import { hashPassword } from '../utils/password.js';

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
  const passwordHash = await hashPassword(u.password);
  const [result] = await pool.query(
    `INSERT INTO Users (username, password, email, user_role, user_avatar)
     VALUES (?, ?, ?, ?, ?)`,
    [u.username, passwordHash, u.email, u.user_role ?? 'user', u.user_avatar ?? null]
  );
  return result.insertId;
}

export async function updateUser(id, u) {
  if (u.password) {
    const passwordHash = await hashPassword(u.password);
    const [result] = await pool.query(
      `UPDATE Users
       SET username = ?, password = ?, email = ?, user_role = ?, user_avatar = ?
       WHERE user_id = ?`,
      [u.username, passwordHash, u.email, u.user_role ?? 'user', u.user_avatar ?? null, id]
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
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [targetRows] = await conn.query(
      'SELECT user_role FROM Users WHERE user_id = ? FOR UPDATE',
      [id]
    );
    if (!targetRows[0]) {
      await conn.commit();
      return false;
    }

    if (targetRows[0].user_role === 'admin') {
      const [adminRows] = await conn.query(
        "SELECT COUNT(*) AS count FROM Users WHERE user_role = 'admin' FOR UPDATE"
      );
      if (Number(adminRows[0].count) <= 1) {
        const err = new Error('Cannot delete the last admin account');
        err.code = 'LAST_ADMIN';
        throw err;
      }
    }

    await conn.query('DELETE FROM Orders WHERE user_id = ?', [id]);
    const [result] = await conn.query('DELETE FROM Users WHERE user_id = ?', [id]);
    await conn.commit();
    return result.affectedRows > 0;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
export async function getUserByUsername(username) {
  const [rows] = await pool.query(
    'SELECT user_id, username, password, email, user_role, user_avatar, created_at FROM Users WHERE username = ?',
    [username]
  );
  return rows[0] ?? null;
}

export async function setPasswordHash(id, passwordHash) {
  await pool.query('UPDATE Users SET password = ? WHERE user_id = ?', [passwordHash, id]);
}
