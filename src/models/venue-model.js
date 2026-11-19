import pool from '../utils/database.js';

export async function getAllVenues() {
  const [rows] = await pool.query('SELECT * FROM Venues ORDER BY name');
  return rows;
}

export async function getVenueById(id) {
  const [rows] = await pool.query('SELECT * FROM Venues WHERE venue_id = ?', [id]);
  return rows[0] ?? null;
}

export async function createVenue(v) {
  const [result] = await pool.query(
    `INSERT INTO Venues (city, address, area_code, name)
     VALUES (?, ?, ?, ?)`,
    [v.city, v.address, v.area_code, v.name]
  );
  return result.insertId;
}

export async function updateVenue(id, v) {
  const [result] = await pool.query(
    `UPDATE Venues 
     SET city = ?, address = ?, area_code = ?, name = ? 
     WHERE venue_id = ?`,
    [v.city, v.address, v.area_code, v.name, id]
  );
  return result.affectedRows > 0;
}

export async function deleteVenue(id) {
  const [result] = await pool.query('DELETE FROM Venues WHERE venue_id = ?', [id]);
  return result.affectedRows > 0;
}