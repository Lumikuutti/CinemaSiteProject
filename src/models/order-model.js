import pool from '../utils/database.js';

// Custom domain error carrying an HTTP status code for controller mapping
export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Shared multi-table JOIN returning full order, user, movie, showing, screen, and venue details
const ORDER_SELECT = `
  SELECT o.order_id, o.user_id, u.username, o.showings_id, o.movie_id,
         o.order_date AS created_at,
         s.showing_date, s.movie_ticket_price, m.movie_name,
         sc.name AS screen_name, v.name AS venue_name, v.city
  FROM Orders o
  JOIN Users u ON o.user_id = u.user_id
  JOIN Showings s ON o.showings_id = s.showings_id
  JOIN Movies m ON s.movie_id = m.movie_id
  JOIN Showing_Screens sc ON s.showing_screen_id = sc.showing_screen_id
  JOIN Venues v ON sc.venue_id = v.venue_id`;

// Fetch all orders ordered newest-first for the admin dashboard
export async function getAllOrders() {
  const [rows] = await pool.query(`${ORDER_SELECT} ORDER BY o.order_date DESC, o.order_id DESC`);
  return rows;
}

// Fetch all orders belonging to a specific user, ordered chronologically by showing time
export async function getOrdersByUser(userId) {
  const [rows] = await pool.query(
    `${ORDER_SELECT} WHERE o.user_id = ? ORDER BY s.showing_date ASC`,
    [userId]
  );
  return rows;
}

// Fetch a single order by primary key, returning null if not found
export async function getOrderById(id) {
  const [rows] = await pool.query(`${ORDER_SELECT} WHERE o.order_id = ?`, [id]);
  return rows[0] ?? null;
}

// Calculate live ticket availability for a showing from max capacity and existing order count
export async function getAvailability(showingId) {
  const [rows] = await pool.query(
    `SELECT s.showing_max_tickets AS max_tickets, COUNT(o.order_id) AS taken
     FROM Showings s
     LEFT JOIN Orders o ON o.showings_id = s.showings_id
     WHERE s.showings_id = ?
     GROUP BY s.showings_id`,
    [showingId]
  );
  if (!rows[0]) return null;

  const max = Number(rows[0].max_tickets);
  const taken = Number(rows[0].taken);
  return { max_tickets: max, taken, remaining: Math.max(0, max - taken) };
}

// Recalculate and persist the denormalized showing_available_tickets column on Showings
async function syncAvailableTickets(conn, showingId) {
  await conn.query(
    `UPDATE Showings sh
     SET sh.showing_available_tickets = GREATEST(
       0,
       sh.showing_max_tickets - (SELECT COUNT(*) FROM Orders o WHERE o.showings_id = sh.showings_id)
     )
     WHERE sh.showings_id = ?`,
    [showingId]
  );
}

// Locks the showing row, then checks that there is still room. Returns the showing row
// (including movie_id, which Orders stores too)
// Must be called inside a transaction so two simultaneous orders can't both grab the last seat
async function assertSeatAvailable(conn, showingId) {
  const [showings] = await conn.query(
    'SELECT showing_max_tickets, movie_id FROM Showings WHERE showings_id = ? FOR UPDATE',
    [showingId]
  );
  if (!showings[0]) throw new OrderError('Showing not found', 404);

  const [countRows] = await conn.query(
    'SELECT COUNT(*) AS taken FROM Orders WHERE showings_id = ?',
    [showingId]
  );
  if (Number(countRows[0].taken) >= Number(showings[0].showing_max_tickets)) {
    throw new OrderError('This showing is sold out', 409);
  }
  return showings[0];
}

// Execute a database callback inside an ACID transaction, rolling back on any thrown error
async function inTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Atomically verify seat capacity, insert the order, and decrement available tickets
export async function createOrder(userId, showingId) {
  return inTransaction(async (conn) => {
    const showing = await assertSeatAvailable(conn, showingId);
    const [result] = await conn.query(
      'INSERT INTO Orders (user_id, showings_id, movie_id) VALUES (?, ?, ?)',
      [userId, showingId, showing.movie_id]
    );
    await syncAvailableTickets(conn, showingId);
    return result.insertId;
  });
}

// Atomically reassign an order's user or showing and resync ticket counts for affected showings
export async function updateOrder(id, { user_id, showings_id }) {
  return inTransaction(async (conn) => {
    const [orders] = await conn.query(
      'SELECT showings_id FROM Orders WHERE order_id = ? FOR UPDATE',
      [id]
    );
    if (!orders[0]) throw new OrderError('Order not found', 404);

    const oldShowingId = Number(orders[0].showings_id);
    const newShowingId = Number(showings_id);

    let showing;
    if (newShowingId !== oldShowingId) {
      // Moved to a different showing: check capacity there
      showing = await assertSeatAvailable(conn, newShowingId);
    } else {
      const [same] = await conn.query('SELECT movie_id FROM Showings WHERE showings_id = ?', [newShowingId]);
      showing = same[0];
    }

    // Keep Orders.movie_id in sync with the showing's movie
    await conn.query(
      'UPDATE Orders SET user_id = ?, showings_id = ?, movie_id = ? WHERE order_id = ?',
      [user_id, newShowingId, showing.movie_id, id]
    );

    await syncAvailableTickets(conn, newShowingId);
    if (newShowingId !== oldShowingId) {
      await syncAvailableTickets(conn, oldShowingId);
    }

    return true;
  });
}

// Atomically delete an order and release its ticket back to the showing's available count
export async function deleteOrder(id) {
  return inTransaction(async (conn) => {
    const [orders] = await conn.query(
      'SELECT showings_id FROM Orders WHERE order_id = ? FOR UPDATE',
      [id]
    );
    if (!orders[0]) return false;

    const showingId = Number(orders[0].showings_id);
    const [result] = await conn.query('DELETE FROM Orders WHERE order_id = ?', [id]);
    await syncAvailableTickets(conn, showingId);
    return result.affectedRows > 0;
  });
}