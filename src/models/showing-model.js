import pool from '../utils/database.js';

// Fetch all screens joined with their venue metadata, sorted by venue and screen name
export async function getAllScreens() {
  const [rows] = await pool.query(
    `SELECT
       s.showing_screen_id,
       s.venue_id,
       s.name AS screen_name,
       s.seats_max,
       v.name AS venue_name,
       v.city
     FROM Showing_Screens s
     JOIN Venues v ON s.venue_id = v.venue_id
     ORDER BY v.name, s.name`
  );
  return rows;
}

// Fetch all showings with joined movie/screen/venue details and live sold/available ticket counts
export async function getAllShowings() {
  const [rows] = await pool.query(
    `SELECT
       sh.showings_id,
       sh.showing_screen_id,
       sh.showing_date,
       sh.showing_max_tickets,
       GREATEST(0, sh.showing_max_tickets - COUNT(o.order_id)) AS showing_available_tickets,
       COUNT(o.order_id) AS tickets_sold,
       sh.movie_id,
       sh.movie_ticket_price,
       m.movie_name,
       s.name AS screen_name,
       s.seats_max,
       v.venue_id,
       v.name AS venue_name,
       v.city
     FROM Showings sh
     JOIN Movies m ON sh.movie_id = m.movie_id
     JOIN Showing_Screens s ON sh.showing_screen_id = s.showing_screen_id
     JOIN Venues v ON s.venue_id = v.venue_id
     LEFT JOIN Orders o ON o.showings_id = sh.showings_id
     GROUP BY sh.showings_id
     ORDER BY sh.showing_date`
  );
  return rows;
}

// Fetch a single showing by primary key with live ticket counts, returning null if not found
export async function getShowingById(id) {
  const [rows] = await pool.query(
    `SELECT
       sh.showings_id,
       sh.showing_screen_id,
       sh.showing_date,
       sh.showing_max_tickets,
       GREATEST(0, sh.showing_max_tickets - COUNT(o.order_id)) AS showing_available_tickets,
       COUNT(o.order_id) AS tickets_sold,
       sh.movie_id,
       sh.movie_ticket_price,
       m.movie_name,
       s.name AS screen_name,
       s.seats_max,
       v.venue_id,
       v.name AS venue_name,
       v.city
     FROM Showings sh
     JOIN Movies m ON sh.movie_id = m.movie_id
     JOIN Showing_Screens s ON sh.showing_screen_id = s.showing_screen_id
     JOIN Venues v ON s.venue_id = v.venue_id
     LEFT JOIN Orders o ON o.showings_id = sh.showings_id
     WHERE sh.showings_id = ?
     GROUP BY sh.showings_id`,
    [id]
  );
  return rows[0] ?? null;
}

// Create a showing capped at the target screen's physical seat capacity --> returns null if screen does not exist
export async function createShowing(s) {
  const [screens] = await pool.query(
    'SELECT seats_max FROM Showing_Screens WHERE showing_screen_id = ?',
    [s.showing_screen_id]
  );
  if (!screens[0]) return null;

  const requested = Number(s.showing_max_tickets);
  const seats = Number(screens[0].seats_max);
  const maxTickets = Number.isInteger(requested) && requested > 0 ? Math.min(requested, seats) : seats;

  const [result] = await pool.query(
    `INSERT INTO Showings
      (showing_screen_id, showing_date, showing_max_tickets, showing_available_tickets, movie_id, movie_ticket_price)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [s.showing_screen_id, s.showing_date, maxTickets, maxTickets, s.movie_id, s.movie_ticket_price]
  );
  return result.insertId;
}

// Update a showing and recalculate remaining seats --> throws CAPACITY_TOO_SMALL if new screen cannot hold sold tickets
export async function updateShowing(id, s) {
  const [screens] = await pool.query(
    'SELECT seats_max FROM Showing_Screens WHERE showing_screen_id = ?',
    [s.showing_screen_id]
  );
  if (!screens[0]) return null;

  const [currentRows] = await pool.query(
    `SELECT sh.showing_max_tickets, COUNT(o.order_id) AS sold_tickets
     FROM Showings sh
     LEFT JOIN Orders o ON o.showings_id = sh.showings_id
     WHERE sh.showings_id = ?
     GROUP BY sh.showings_id`,
    [id]
  );
  if (!currentRows[0]) return false;

  const soldTickets = Number(currentRows[0].sold_tickets);
  const newMaxTickets = Number(screens[0].seats_max);

  if (newMaxTickets < soldTickets) {
    const err = new Error(
      `Cannot change screen, because it has ${newMaxTickets} seats, and ${soldTickets} tickets have already been sold.`
    );
    err.code = 'CAPACITY_TOO_SMALL';
    throw err;
  }

  const newAvailableTickets = newMaxTickets - soldTickets;

  const [result] = await pool.query(
    `UPDATE Showings
     SET showing_screen_id = ?, showing_date = ?, showing_max_tickets = ?, showing_available_tickets = ?, movie_id = ?, movie_ticket_price = ?
     WHERE showings_id = ?`,
    [s.showing_screen_id, s.showing_date, newMaxTickets, newAvailableTickets, s.movie_id, s.movie_ticket_price, id]
  );
  return result.affectedRows > 0;
}

// Delete a showing by ID and return true if a row was removed
export async function deleteShowing(id) {
  const [result] = await pool.query('DELETE FROM Showings WHERE showings_id = ?', [id]);
  return result.affectedRows > 0;
}