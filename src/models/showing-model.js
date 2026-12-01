import pool from '../utils/database.js';

// Number of orders (= tickets) already placed for the showing
const TICKETS_SOLD = `(SELECT COUNT(*) FROM Orders o WHERE o.showings_id = s.showings_id) AS tickets_sold`;

export async function getAllScreens() {
  const [rows] = await pool.query(
    `SELECT sc.showing_screen_id, sc.name AS screen_name, sc.seats_max, v.venue_id, v.name AS venue_name, v.city
     FROM Showing_Screens sc
     JOIN Venues v ON sc.venue_id = v.venue_id
     ORDER BY v.venue_id, sc.showing_screen_id`
  );
  return rows;
}

export async function getAllShowings() {
  const [rows] = await pool.query(
    `SELECT s.*, ${TICKETS_SOLD}, m.movie_name, sc.name AS screen_name, sc.seats_max, v.venue_id, v.name AS venue_name, v.city
     FROM Showings s
     JOIN Movies m ON s.movie_id = m.movie_id
     JOIN Showing_Screens sc ON s.showing_screen_id = sc.showing_screen_id
     JOIN Venues v ON sc.venue_id = v.venue_id
     ORDER BY s.showing_date ASC`
  );
  return rows;
}

export async function getShowingById(id) {
  const [rows] = await pool.query(
    `SELECT s.*, ${TICKETS_SOLD}, m.movie_name, sc.name AS screen_name, sc.seats_max, v.venue_id, v.name AS venue_name, v.city
     FROM Showings s
     JOIN Movies m ON s.movie_id = m.movie_id
     JOIN Showing_Screens sc ON s.showing_screen_id = sc.showing_screen_id
     JOIN Venues v ON sc.venue_id = v.venue_id
     WHERE s.showings_id = ?`,
    [id]
  );
  return rows[0] ?? null;
}

export async function createShowing(s) {
  const [screens] = await pool.query(
    'SELECT seats_max FROM Showing_Screens WHERE showing_screen_id = ?',
    [s.showing_screen_id]
  );
  if (!screens[0]) return null;

  const maxTickets = s.showing_max_tickets ?? screens[0].seats_max;

  const [result] = await pool.query(
    `INSERT INTO Showings (showing_screen_id, showing_date, showing_max_tickets, movie_id, movie_ticket_price)
     VALUES (?, ?, ?, ?, ?)`,
    [s.showing_screen_id, s.showing_date, maxTickets, s.movie_id, s.movie_ticket_price]
  );
  return result.insertId;
}

export async function updateShowing(id, s) {
  const [screens] = await pool.query(
    'SELECT showing_screen_id FROM Showing_Screens WHERE showing_screen_id = ?',
    [s.showing_screen_id]
  );
  if (!screens[0]) return null;

  const [result] = await pool.query(
    `UPDATE Showings
     SET showing_screen_id = ?, showing_date = ?, showing_max_tickets = ?, movie_id = ?, movie_ticket_price = ?
     WHERE showings_id = ?`,
    [s.showing_screen_id, s.showing_date, s.showing_max_tickets, s.movie_id, s.movie_ticket_price, id]
  );
  return result.affectedRows > 0;
}

export async function deleteShowing(id) {
  const [result] = await pool.query('DELETE FROM Showings WHERE showings_id = ?', [id]);
  return result.affectedRows > 0;
}